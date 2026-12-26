/**
 * PixelGameKit - 繧ｹ繝・・繧ｸ繧ｨ繝・ぅ繧ｿ v4・郁ｩｳ邏ｰ險ｭ螳壹ヱ繝阪Ν蟇ｾ蠢懶ｼ・
 */

const StageEditor = {
    canvas: null,
    ctx: null,
    tileSize: 20,

    // ズーム倍率（1〜4の整数倍）
    zoomScale: 1,
    MIN_ZOOM: 1,
    MAX_ZOOM: 4,
    
    // 翻訳ヘルパー
    t(id) {
        if (typeof App === 'undefined' || !App.I18N) return id;
        const entry = App.I18N[id];
        if (!entry) return id;
        return entry[App.currentLang] || entry['JPN'] || id;
    },

    // SE名取得（sounds配列のname値をそのまま使用）
    getSeName(se) {
        if (!se) return this.t('U220');
        return se.name;
    },

    // 迥ｶ諷・
    currentTool: 'pen',
    previousTool: 'pen',
    currentLayer: 'fg', // FG縺ｮ縺ｿ菴ｿ逕ｨ・・G縺ｯ蜊倩牡閭梧勹・・
    selectedTemplate: null,
    templates: [],

    // 險ｭ螳壹ヱ繝阪Ν
    isConfigOpen: false,
    isConfigExpanded: false,
    editingTemplate: null,
    editingIndex: -1, // -1:譁ｰ隕・ 0莉･荳・邱ｨ髮・
    draggedSpriteIndex: null,

    // UNDO螻･豁ｴ
    undoHistory: [],
    maxUndoHistory: 20,

    // 遽・峇驕ｸ謚槭・繝壹・繧ｹ繝医Δ繝ｼ繝・
    selectionMode: false,
    selectionStart: null,
    selectionEnd: null,
    rangeClipboard: null,
    pasteMode: false,
    pasteData: null,
    pasteOffset: { x: 0, y: 0 },
    isMovingSelection: false,
    selectionMoveStart: null,
    isFloating: false,
    floatingData: null,
    floatingEntities: null, // Added for entities
    floatingPos: { x: 0, y: 0 },
    isSelecting: false,

    init() {
        this.canvas = document.getElementById('stage-canvas');
        if (this.canvas) {
            this.ctx = this.canvas.getContext('2d');
        }

        // 描画エンジン初期化
        this.renderer = new StageRenderer();
        this.templateManager = new StageTemplateManager(this);
        this.stageSettings = new StageSettings(this);
        this.canvasInput = new StageCanvasInput(this);

        this.initTools();
        this.initAddTileButton();
        this.initConfigPanel();
        this.initSpriteSelectPopup();
        this.initTemplateList();
        this.initCanvasEvents();
        this.initStageSettings();
        this.resize();
    },

    refresh() {
        // キャンバスを再取得（DOM更新対応）
        this.canvas = document.getElementById('stage-canvas');
        if (this.canvas) {
            this.ctx = this.canvas.getContext('2d');
        }

        if (this.renderer) this.renderer.clearSpriteCache();
        this.initTemplateList();
        this.initCanvasEvents();
        this.updateStageSettingsUI();
        this.resetScrollToBottomLeft();
        this.resize();
        this.render();
    },

    resetScrollToBottomLeft() {
        this.canvasScrollX = 0;
        const stageHeight = App.projectData?.stage?.height ?? 16;
        const tileSize = this.tileSize || 20;
        const stagePixelHeight = stageHeight * tileSize;
        this.canvasScrollY = stagePixelHeight > 320 ? -(stagePixelHeight - 320) : 0;
    },

    // ========== 繝・・繝ｫ繝舌・ ==========
    initTools() {
        this.toolsInitialized = true;

        // 繧ｹ繝・・繧ｸ逕ｻ髱｢蟆ら畑縺ｮ繝・・繝ｫ繝懊ち繝ｳ繧帝∈謚・
        document.querySelectorAll('#stage-tools .paint-tool-btn').forEach(btn => {
            let longPressTimer = null;

            const startLongPress = () => {
                if (btn.dataset.tool === 'eraser') {
                    longPressTimer = setTimeout(() => {
                        this.clearAllTiles();
                        longPressTimer = null;
                    }, 800);
                }
            };

            const cancelLongPress = () => {
                if (longPressTimer) {
                    clearTimeout(longPressTimer);
                    longPressTimer = null;
                }
            };

            // 繝槭え繧ｹ繧､繝吶Φ繝・
            btn.addEventListener('mousedown', startLongPress);
            btn.addEventListener('mouseup', cancelLongPress);
            btn.addEventListener('mouseleave', cancelLongPress);

            // 繧ｿ繝・メ繧､繝吶Φ繝・
            btn.addEventListener('touchstart', startLongPress, { passive: true });
            btn.addEventListener('touchend', cancelLongPress);

            btn.addEventListener('click', () => {
                const tool = btn.dataset.tool;

                switch (tool) {
                    case 'undo':
                        this.undo();
                        return;
                    case 'select':
                        this.startSelectionMode();
                        break;
                    case 'copy':
                        this.copySelection();
                        return;
                    case 'paste':
                        this.pasteTiles();
                        return;
                    case 'flip-v':
                        this.flipVertical();
                        return;
                    case 'flip-h':
                        this.flipHorizontal();
                        return;
                    case 'eraser':
                        // 選択範囲がある場合は範囲内を削除
                        if (this.selectionMode && this.selectionStart && this.selectionEnd) {
                            this.eraseSelection();
                            return;
                        }
                        this.cancelSelectionMode();
                        break;
                    default:
                        // 選択モードキャンセル
                        this.cancelSelectionMode();
                        break;
                }

                // 謠冗判繝・・繝ｫ縺ｮ蝣ｴ蜷医√き繝ｬ繝ｳ繝医ヤ繝ｼ繝ｫ繧呈峩譁ｰ
                if (['pen', 'eraser', 'fill', 'eyedropper', 'select', 'hand'].includes(tool)) {
                    // ハンドツール再押下: 直前のツールへ戻る
                    if (tool === 'hand' && this.currentTool === 'hand') {
                        const restore = this.previousTool;
                        if (restore === 'select') {
                            this.startSelectionMode();
                        } else {
                            this.currentTool = restore;
                            document.querySelectorAll('#stage-tools .paint-tool-btn').forEach(b => {
                                b.classList.toggle('active', b.dataset.tool === restore);
                            });
                        }
                        return;
                    }
                    if (tool === 'hand') this.previousTool = this.currentTool;
                    this.currentTool = tool;
                    document.querySelectorAll('#stage-tools .paint-tool-btn').forEach(b => {
                        b.classList.toggle('active', b.dataset.tool === tool);
                    });
                }
            });
        });
    },

    // ========== 閭梧勹濶ｲ蜿門ｾ・==========
    getBackgroundColor() {
        // 繧ｹ繝・・繧ｸ險ｭ螳壹・閭梧勹濶ｲ繧剃ｽｿ逕ｨ
        return App.projectData.stage?.bgColor || App.projectData.stage?.backgroundColor || '#3CBCFC';
    },

    // ========== 繧ｹ繝励Λ繧､繝医ぐ繝｣繝ｩ繝ｪ繝ｼ・医ラ繝ｩ繝・げ蜈・ｼ・==========
    initSpriteGallery() {
        const container = document.getElementById('stage-sprite-list');
        if (!container) return;

        container.innerHTML = '';

        App.projectData.sprites.forEach((sprite, index) => {
            const div = document.createElement('div');
            div.className = 'stage-sprite-item';
            div.draggable = true;

            const miniCanvas = document.createElement('canvas');
            miniCanvas.width = 16;
            miniCanvas.height = 16;
            this.renderSpriteToMiniCanvas(sprite, miniCanvas, this.getBackgroundColor());
            div.style.backgroundImage = `url(${miniCanvas.toDataURL()})`;
            div.style.backgroundSize = 'cover';

            div.addEventListener('dragstart', (e) => {
                this.draggedSpriteIndex = index;
                div.classList.add('dragging');
                e.dataTransfer.setData('text/plain', index.toString());
            });

            div.addEventListener('dragend', () => {
                div.classList.remove('dragging');
            });

            container.appendChild(div);
        });
    },

    // ========== 繧ｿ繧､繝ｫ霑ｽ蜉繝懊ち繝ｳ ==========
    initAddTileButton() {
        const addBtn = document.getElementById('add-tile-btn');
        if (addBtn) {
            addBtn.addEventListener('click', () => this.openTypeSelectPopup());
        }
    },

    // 螻樊ｧ驕ｸ謚槭・繝・・繧｢繝・・繧帝幕縺・
    openTypeSelectPopup() {
        const popup = document.getElementById('type-select-popup');
        if (popup) {
            popup.classList.remove('hidden');
            this.initTypeSelectEvents();
        }
    },

    closeTypeSelectPopup() {
        const popup = document.getElementById('type-select-popup');
        if (popup) {
            popup.classList.add('hidden');
        }
    },

    initTypeSelectEvents() {
        // 繧ｭ繝｣繝ｳ繧ｻ繝ｫ繝懊ち繝ｳ
        const cancelBtn = document.getElementById('type-select-cancel');
        if (cancelBtn) {
            cancelBtn.onclick = () => this.closeTypeSelectPopup();
        }

        // 螻樊ｧ驕ｸ謚槭・繧ｿ繝ｳ
        document.querySelectorAll('.type-select-item').forEach(btn => {
            btn.onclick = () => {
                const type = btn.dataset.type;
                this.closeTypeSelectPopup();
                this.addNewTile(type);
            };
        });
    },

    addNewTile(type) {
        // 譁ｰ隕上ち繧､繝ｫ菴懈・
        this.editingTemplate = this.createDefaultTemplate(type);
        this.editingIndex = -1;
        this.openConfigPanel();
    },

    createDefaultTemplate(type) {
        const spriteKeys = this.getSpriteKeysForType(type);
        const sprites = {};
        spriteKeys.forEach(key => {
            sprites[key] = { frames: [], speed: 4, loop: true };
        });

        return {
            type: type,
            sprites: sprites,
            config: this.getDefaultConfig(type)
        };
    },

    getSpriteKeysForType(type) {
        switch (type) {
            case 'player':
                return ['idle', 'walk', 'climb', 'jump', 'attack', 'death', 'shot', 'life'];
            case 'enemy':
                return ['idle', 'walk', 'climb', 'jump', 'attack', 'death', 'shot'];
            case 'material':
            case 'item':
                return ['main'];
            default:
                return ['main'];
        }
    },

    getDefaultConfig(type) {
        switch (type) {
            case 'player':
                return { life: 3, lifeCount: 3, speed: 5, jumpPower: 8, wJump: false, shotMaxRange: 3 };
            case 'enemy':
                return { life: 1, lifeCount: 1, speed: 3, jumpPower: 8, shotMaxRange: 3, move: 'patrol' };
            case 'material':
                return { collision: true, life: -1 };
            case 'item':
                return { itemType: 'coin' };
            default:
                return {};
        }
    },

    // ========== 險ｭ螳壹ヱ繝阪Ν ==========
    initConfigPanel() {
        const closeBtn = document.getElementById('config-close-btn');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => this.closeConfigPanel());
        }

        const saveBtn = document.getElementById('config-save-btn');
        if (saveBtn) {
            saveBtn.addEventListener('click', () => this.saveTemplate());
        }

        this.initConfigPanelSwipe();
    },

    // ハンドル領域の上下スワイプで拡大/縮小
    initConfigPanelSwipe() {
        const header = document.getElementById('tile-config-header');
        if (!header) return;

        const THRESHOLD = 24; // 判定に必要な移動量(px)
        let startY = null;

        const onEnd = (endY) => {
            if (startY === null) return;
            const dy = endY - startY;
            startY = null;
            if (dy <= -THRESHOLD) this.expandConfigPanel();
            else if (dy >= THRESHOLD) {
                // 「小」状態で下スワイプした場合はパネルを閉じる（✕ボタンと同じ挙動）
                if (this.isConfigExpanded) this.collapseConfigPanel();
                else this.closeConfigPanel();
            }
        };

        header.addEventListener('touchstart', (e) => {
            if (e.touches.length !== 1) return;
            startY = e.touches[0].clientY;
        }, { passive: true });
        header.addEventListener('touchmove', (e) => {
            // 縦方向のスワイプ中はスクロール抑止
            if (startY !== null && e.cancelable) e.preventDefault();
        }, { passive: false });
        header.addEventListener('touchend', (e) => {
            const t = e.changedTouches[0];
            onEnd(t ? t.clientY : startY);
        });
        header.addEventListener('touchcancel', () => { startY = null; });

        // マウス（PC）
        header.addEventListener('mousedown', (e) => {
            startY = e.clientY;
            const up = (ev) => {
                onEnd(ev.clientY);
                window.removeEventListener('mouseup', up);
            };
            window.addEventListener('mouseup', up);
        });
    },

    // ステージ画面側の paint-content-wrapper を返す（同IDが複数存在するため closest で解決）
    getConfigWrapper() {
        const panel = document.getElementById('tile-config-panel');
        return panel ? panel.closest('#paint-content-wrapper') : null;
    },

    expandConfigPanel() {
        if (this.isConfigExpanded) return;
        const panel = document.getElementById('tile-config-panel');
        const wrapper = this.getConfigWrapper();
        if (panel) panel.classList.add('expanded');
        if (wrapper) wrapper.classList.add('tile-config-expanded');
        this.isConfigExpanded = true;
    },

    collapseConfigPanel() {
        if (!this.isConfigExpanded) return;
        const panel = document.getElementById('tile-config-panel');
        const wrapper = this.getConfigWrapper();
        if (panel) panel.classList.remove('expanded');
        if (wrapper) wrapper.classList.remove('tile-config-expanded');
        this.isConfigExpanded = false;
    },

    // 螻樊ｧ繝ｩ繝吶Ν陦ｨ遉ｺ逕ｨ縺ｮ繝槭ャ繝斐Φ繧ｰ
    typeLabels: {
        player: 'U193',
        enemy: 'U194',
        material: 'U195',
        item: 'U196',
        goal: 'U197'
    },

    openConfigPanel() {
        // 繧ｹ繝・・繧ｸ險ｭ螳壹ヱ繝阪Ν繧帝哩縺倥ｋ
        const stageSettingsPanel = document.getElementById('stage-settings-panel');
        if (stageSettingsPanel) stageSettingsPanel.classList.add('collapsed');

        const panel = document.getElementById('tile-config-panel');
        if (panel && this.editingTemplate) {
            panel.classList.remove('hidden');
            this.isConfigOpen = true;

            // 螻樊ｧ繝ｩ繝吶Ν繧呈峩譁ｰ
            const typeLabel = document.getElementById('tile-type-label');
            if (typeLabel) {
                const labelId = this.typeLabels[this.editingTemplate.type];
                typeLabel.textContent = labelId ? this.t(labelId) : this.editingTemplate.type;
            }

            this.renderConfigContent();

            // 繝代ロ繝ｫ繧貞・鬆ｭ縺ｫ繧ｹ繧ｯ繝ｭ繝ｼ繝ｫ
            panel.scrollTop = 0;
        }
    },

    closeConfigPanel() {
        const panel = document.getElementById('tile-config-panel');
        if (panel) {
            // 閉じる際は拡大状態を必ず初期に戻す
            this.collapseConfigPanel();
            panel.classList.add('hidden');
            this.isConfigOpen = false;
            this.editingTemplate = null;
            this.editingIndex = -1;
        }
    },

    renderConfigContent() {
        const spriteSection = document.getElementById('sprite-config-section');
        const paramSection = document.getElementById('param-config-section');
        if (!spriteSection || !paramSection || !this.editingTemplate) return;

        // 属性ラベルを更新（言語切替時にも反映されるようにここで更新）
        const typeLabel = document.getElementById('tile-type-label');
        if (typeLabel) {
            const labelId = this.typeLabels[this.editingTemplate.type];
            typeLabel.textContent = labelId ? this.t(labelId) : this.editingTemplate.type;
        }

        const type = this.editingTemplate.type;
        let spriteRows = '';

        if (type === 'player' || type === 'enemy') {
            // スプライトセクション: 立ち・歩き・のぼる・ジャンプ・攻撃（プレイヤー変身時は変身アイテムを攻撃の下に追加）
            const basePlayerIdx = (App.projectData.templates || []).findIndex(t => t.type === 'player');
            const isBasePlayer = type === 'player' && this.editingIndex === basePlayerIdx;
            let baseSprites = ['idle', 'walk', 'climb', 'jump', 'attack', 'death'];
            if (type === 'player' && !isBasePlayer) {
                baseSprites = ['idle', 'walk', 'climb', 'jump', 'attack', 'death', 'transformItem'];
            }
            const cfg = this.editingTemplate.config || {};
            baseSprites.forEach(key => {
                spriteRows += this.renderSpriteRow(key);
                // デッド行の直下に「＆ダメージ」トグル（プレイヤーのみ）
                if (key === 'death' && type === 'player') {
                    spriteRows += this.renderToggle(this.t('U604'), 'deathOnDamage', cfg.deathOnDamage);
                }
            });
        } else {
            // その他（material, item, goal）: 従来通り全スプライト行
            const spriteKeys = this.getSpriteKeysForType(type);
            spriteKeys.forEach(key => { spriteRows += this.renderSpriteRow(key); });
        }

        spriteSection.innerHTML = this.renderCard(this.t('U470'), spriteRows);

        // パラメータセクション
        paramSection.innerHTML = this.renderParamSection(type);

        this.initConfigEvents();
    },

    // 中項目カード（見出し付きの区切り枠）
    renderCard(label, innerHtml) {
        return `
            <div class="config-card">
                <div class="config-card-label">${label}</div>
                <div class="config-card-body">${innerHtml}</div>
            </div>
        `;
    },

    // メッセージアイテムの文字制限（k8x12フォント対応文字のみ: ひらがな・カタカナ・英数字・基本句読点）
    // 加重カウントで上限60単位（全角=2 / 半角=1 → 全角30字 or 半角60字 相当）
    // 半角判定の範囲は game-renderer.js の isHalfWidth と揃えること
    _filterEasterMessage(str) {
        if (!str) return str;
        const isHalf = (cp) => (cp >= 0x0020 && cp <= 0x007E) || (cp >= 0xFF61 && cp <= 0xFF9F);
        const isAllowed = (cp) => (
            isHalf(cp) ||
            (cp >= 0x3000 && cp <= 0x303F) ||       // 全角句読点・括弧
            (cp >= 0x3040 && cp <= 0x309F) ||       // ひらがな
            (cp >= 0x30A0 && cp <= 0x30FF) ||       // カタカナ
            (cp >= 0xFF01 && cp <= 0xFF5E)          // 全角英数記号
        );
        const result = [];
        let units = 0;
        for (const ch of str) {
            const cp = ch.codePointAt(0);
            if (!isAllowed(cp)) continue;
            const u = isHalf(cp) ? 1 : 2;
            if (units + u > 60) break;
            result.push(ch);
            units += u;
        }
        return result.join('');
    },


    renderSpriteRow(slot) {
        const spriteData = this.editingTemplate.sprites[slot] || { frames: [], speed: 4, loop: true };
        const speed = spriteData.speed ?? 4;
        const firstFrame = spriteData.frames?.[0];

        // 繧ｹ繝ｭ繝・ヨ陦ｨ遉ｺ蜷・
        const labels = {
            idle: this.t('U198'), walk: this.t('U199'), climb: this.t('U200'), jump: this.t('U201'),
            attack: this.t('U202'), death: this.t('U603'),
            shot: this.t('U203'), life: this.t('U204'), main: this.t('U203'),
            transformItem: this.t('U205')
        };

        return `
            <div class="sprite-row" data-slot="${slot}">
                <span class="sprite-row-label">${labels[slot] || slot.toUpperCase()}</span>
                <div class="sprite-slot" data-slot="${slot}">
                    ${firstFrame !== undefined ? `<canvas width="16" height="16" data-sprite="${firstFrame}"></canvas>` : ''}
                </div>
                <!-- 騾溷ｺｦ險ｭ螳壹ヶ繝ｭ繝・け繧ｲ繝ｼ繧ｸ (1-20 -> 5谿ｵ髫・ -->
                <div class="block-gauge" data-type="speed" data-slot="${slot}" data-min="1" data-max="20">
                    ${this.renderBlockGaugeItems(slot, speed, 1, 20, true)}
                </div>
            </div>
        `;
    },

    renderParamSection(type) {
        const config = this.editingTemplate.config || {};
        let html = '';

        if (type === 'player' || type === 'enemy') {
            // ==== 能力カード ====
            let abilityHtml = '';
            if (type === 'player') {
                abilityHtml += this.renderSliderWithCheck(this.t('U207'), 'speed', config.speed ?? 5, 1, 10, this.t('U451'), 'bDash', config.bDash);
                abilityHtml += this.renderSliderWithCheck(this.t('U208'), 'jumpPower', config.jumpPower ?? 8, 1, 20, this.t('U209'), 'wJump', config.wJump);
                abilityHtml += this.renderSpriteRow('life');
                abilityHtml += this.renderSlider(this.t('U210'), 'life', config.life ?? 3, 1, 5);
            } else {
                abilityHtml += this.renderSlider(this.t('U207'), 'speed', config.speed ?? 5, 1, 10);
                abilityHtml += this.renderSlider(this.t('U208'), 'jumpPower', config.jumpPower ?? 8, 1, 20);
                abilityHtml += this.renderSlider(this.t('U210'), 'life', config.life ?? 1, 1, 5);
            }
            html += this.renderCard(this.t('U206'), abilityHtml);

            // ==== 特性カード（てき専用） ====
            if (type === 'enemy') {
                let traitHtml = '';
                traitHtml += `
                    <div class="param-row">
                        <span class="param-label">${this.t('U424')}</span>
                        <select class="param-select" data-key="move">
                            <option value="idle" ${config.move === 'idle' ? 'selected' : ''}>${this.t('U213')}</option>
                            <option value="patrol" ${config.move === 'patrol' ? 'selected' : ''}>${this.t('U212')}</option>
                            <option value="zigzag" ${config.move === 'zigzag' ? 'selected' : ''}>${this.t('U455')}</option>
                            <option value="jump" ${config.move === 'jump' ? 'selected' : ''}>${this.t('U214')}</option>
                            <option value="jumpPatrol" ${config.move === 'jumpPatrol' ? 'selected' : ''}>${this.t('U215')}</option>
                            <option value="chase" ${config.move === 'chase' ? 'selected' : ''}>${this.t('U216')}</option>
                            <option value="rush" ${config.move === 'rush' ? 'selected' : ''}>${this.t('U217')}</option>
                            <option value="clinging" ${config.move === 'clinging' ? 'selected' : ''}>${this.t('U448')}</option>
                        </select>
                    </div>
                `;
                if (config.move !== 'clinging') {
                    traitHtml += this.renderToggle(this.t('U218'), 'isAerial', config.isAerial);
                }
                traitHtml += this.renderToggle(this.t('U219'), 'isBoss', config.isBoss);
                {
                    const itemTemplates = (App.projectData.templates || [])
                        .map((t, i) => ({ t, i }))
                        .filter(({ t }) => t.type === 'item');
                    if (itemTemplates.length > 0) {
                        const typeNameMap = {
                            coin: this.t('U221'), muteki: this.t('U222'), lifeup: this.t('U223'),
                            clear: this.t('U224'), weapon: this.t('U225'), bomb: this.t('U226'),
                            key: this.t('U254'), easter: this.t('U227'),
                        };
                        const typeSeq = {};
                        const dropOptions = itemTemplates.map(({ t, i }) => {
                            const typeName = typeNameMap[t.config?.itemType] || t.config?.itemType || this.t('U076');
                            typeSeq[typeName] = (typeSeq[typeName] || 0) + 1;
                            const label = typeName + typeSeq[typeName];
                            const sel = config.dropItem === i ? 'selected' : '';
                            return `<option value="${i}" ${sel}>${label}</option>`;
                        }).join('');
                        traitHtml += `
                            <div class="param-row">
                                <span class="param-label">${this.t('U425')}</span>
                                <div class="param-select-with-preview">
                                    <select class="param-select" data-key="dropItem">
                                        <option value="none" ${!config.dropItem || config.dropItem === 'none' ? 'selected' : ''}>${this.t('U220')}</option>
                                        ${dropOptions}
                                    </select>
                                    <canvas class="drop-item-preview" width="16" height="16"></canvas>
                                </div>
                            </div>
                        `;
                    }
                }
                html += this.renderCard(this.t('U211'), traitHtml);
            }

            // ==== 武器カード ====
            let weaponHtml = '';
            weaponHtml += this.renderSpriteRow('shot');
            weaponHtml += `
                <div class="param-row">
                    <span class="param-label">${this.t('U428')}</span>
                    <select class="param-select" data-key="shotType">
                        <option value="melee" ${config.shotType === 'melee' ? 'selected' : ''}>${this.t('U229')}</option>
                        <option value="straight" ${config.shotType === 'straight' || !config.shotType ? 'selected' : ''}>${this.t('U230')}</option>
                        <option value="arc" ${config.shotType === 'arc' ? 'selected' : ''}>${this.t('U231')}</option>
                        <option value="rise" ${config.shotType === 'rise' ? 'selected' : ''}>${this.t('U459')}</option>
                        <option value="drop" ${config.shotType === 'drop' ? 'selected' : ''}>${this.t('U232')}</option>
                        <option value="spread" ${config.shotType === 'spread' ? 'selected' : ''}>${this.t('U233')}</option>
                        <option value="boomerang" ${config.shotType === 'boomerang' ? 'selected' : ''}>${this.t('U234')}</option>
                        <option value="pinball" ${config.shotType === 'pinball' ? 'selected' : ''}>${this.t('U235')}</option>
                        <option value="orbit" ${config.shotType === 'orbit' ? 'selected' : ''}>${this.t('U236')}</option>
                    </select>
                </div>
            `;
            weaponHtml += this.renderBlockGauge(this.t('U237'), 'shotSpeed', config.shotSpeed ?? 3, 1, 5);
            weaponHtml += this.renderBlockGauge(this.t('U238'), 'shotRate', config.shotRate ?? 3, 1, 5);
            weaponHtml += this.renderBlockGauge(this.t('U239'), 'shotMaxRange', config.shotMaxRange ?? 3, 1, 5);
            if (type === 'player') {
                weaponHtml += this.renderToggle(this.t('U423'), 'weaponFromStart', config.weaponFromStart ?? true);
            }
            html += this.renderCard(this.t('U228'), weaponHtml);

        } else if (type === 'material') {
            let inner = '';
            inner += `
                <div class="param-row">
                    <span class="param-label">${this.t('U426')}</span>
                    <select class="param-select" data-key="gimmick">
                        <option value="none" ${!config.gimmick || config.gimmick === 'none' ? 'selected' : ''}>${this.t('U220')}</option>
                        <option value="moveH" ${config.gimmick === 'moveH' ? 'selected' : ''}>${this.t('U245')}</option>
                        <option value="moveV" ${config.gimmick === 'moveV' ? 'selected' : ''}>${this.t('U246')}</option>
                        <option value="fall" ${config.gimmick === 'fall' ? 'selected' : ''}>${this.t('U247')}</option>
                        <option value="ladder" ${config.gimmick === 'ladder' ? 'selected' : ''}>${this.t('U248')}</option>
                        <option value="spring" ${config.gimmick === 'spring' ? 'selected' : ''}>${this.t('U249')}</option>
                        <option value="door" ${config.gimmick === 'door' ? 'selected' : ''}>${this.t('U250')}</option>
                        <option value="spawner" ${config.gimmick === 'spawner' ? 'selected' : ''}>${this.t('U456')}</option>
                        <option value="damage" ${config.gimmick === 'damage' ? 'selected' : ''}>${this.t('U605')}</option>
                        <option value="sign" ${config.gimmick === 'sign' ? 'selected' : ''}>${this.t('U606')}</option>
                    </select>
                </div>
            `;
            if (config.gimmick === 'sign') {
                inner += this.renderToggle(this.t('U252'), 'passable', config.collision === false);
                inner += `
                    <div class="param-row">
                        <span class="param-label">${this.t('U445')}</span>
                        <input type="text" class="param-input" data-key="signMessage"
                               value="${config.signMessage || ''}"
                               placeholder="${this.t('U255')}">
                    </div>
                `;
            }
            if (config.gimmick === 'spring') {
                inner += this.renderBlockGauge(this.t('U251'), 'springPower', config.springPower ?? 3, 1, 5);
            }
            if (config.gimmick === 'spawner') {
                inner += this.renderPassableAndLife(config);
                const templates = App.projectData.templates || [];
                const enemyTemplates = templates
                    .map((t, i) => ({ t, i }))
                    .filter(({ t }) => t.type === 'enemy');
                if (enemyTemplates.length > 0) {
                    if (config.spawnerEnemy === undefined) {
                        config.spawnerEnemy = enemyTemplates[0].i;
                    }
                    let options = enemyTemplates.map(({ i }, seq) =>
                        `<option value="${i}" ${config.spawnerEnemy === i ? 'selected' : ''}>${this.t('U457')}${seq + 1}</option>`
                    ).join('');
                    inner += `
                        <div class="param-row">
                            <span class="param-label">${this.t('U457')}</span>
                            <div class="param-select-with-preview">
                                <select class="param-select" data-key="spawnerEnemy">${options}</select>
                                <canvas class="spawner-enemy-preview" width="16" height="16"></canvas>
                            </div>
                        </div>
                    `;
                }
                inner += this.renderBlockGauge(this.t('U458'), 'spawnerRate', config.spawnerRate ?? 3, 1, 5);
            }
            if (!config.gimmick || config.gimmick === 'none') {
                inner += this.renderPassableAndLife(config);
            }
            html += this.renderCard(this.t('U471'), inner);
        } else if (type === 'item') {
            let inner = '';
            inner += `
                <div class="param-row">
                    <span class="param-label">${this.t('U427')}</span>
                    <select class="param-select" data-key="itemType">
                        <option value="coin" ${config.itemType === 'coin' ? 'selected' : ''}>${this.t('U221')}</option>
                        <option value="muteki" ${config.itemType === 'muteki' ? 'selected' : ''}>${this.t('U222')}</option>
                        <option value="lifeup" ${config.itemType === 'lifeup' ? 'selected' : ''}>${this.t('U223')}</option>
                        <option value="clear" ${config.itemType === 'clear' ? 'selected' : ''}>${this.t('U224')}</option>
                        <option value="weapon" ${config.itemType === 'weapon' ? 'selected' : ''}>${this.t('U225')}</option>
                        <option value="bomb" ${config.itemType === 'bomb' ? 'selected' : ''}>${this.t('U226')}</option>
                        <option value="key" ${config.itemType === 'key' ? 'selected' : ''}>${this.t('U254')}</option>
                        <option value="easter" ${config.itemType === 'easter' ? 'selected' : ''}>${this.t('U227')}</option>
                    </select>
                </div>
            `;
            if (config.itemType === 'easter') {
                inner += `
                    <div class="param-row">
                        <span class="param-label">${this.t('U445')}</span>
                        <input type="text" class="param-input" data-key="easterMessage"
                               value="${config.easterMessage || ''}"
                               placeholder="${this.t('U255')}">
                    </div>
                `;
            }
            html += this.renderCard(this.t('U471'), inner);
        }

        return html;
    },

    renderSlider(label, key, value, min, max) {
        // ブロックゲージに統合。スライダーは非推奨
        return this.renderBlockGauge(label, key, value, min, max);
    },

    renderBlockGauge(label, key, value, min, max) {
        let mappedValue = value;

        // 特殊ケース: lifeで-1は無限
        if (key === 'life' && min === -1) {
            if (value === -1) mappedValue = 5; // 無限は5番目（全点灯）
            else mappedValue = Math.min(value, 5);
        } else if (key === 'jumpPower') {
            // jumpPower は非線形マッピング（タイル到達数で均等化）
            mappedValue = SpriteUtils.jumpToGaugeLevel(value);
        } else {
            // 通常のマッピング: min-max を 1-5 にマッピング
            const range = max - min;
            mappedValue = Math.round(((value - min) / range) * 4) + 1;
            mappedValue = Math.max(1, Math.min(5, mappedValue));
        }

        let blocks = '';
        for (let i = 1; i <= 5; i++) {
            const active = i <= mappedValue ? 'active' : '';
            blocks += `<span class="block-gauge-item ${active}" data-key="${key}" data-index="${i}"></span>`;
        }

        const infinityDisplay = (key === 'life' && min === -1 && mappedValue === 5) ? 'inline' : 'none';
        return `
            <div class="param-row param-row-gauge">
                <span class="param-label">${label}</span>
                <div class="block-gauge" data-key="${key}" data-min="${min}" data-max="${max}">
                    ${blocks}
                </div>
                <span class="gauge-infinity" style="display: ${infinityDisplay}; margin-left: 6px; font-weight: bold; color: #888;">∞</span>
            </div>
        `;
    },

    renderSliderWithCheck(label, sliderKey, sliderValue, min, max, checkLabel, checkKey, checkValue) {
        // ゲージ行 + サブトグル行（小項目下にトグルを配置）
        return `
            <div class="param-row param-row-gauge">
                <span class="param-label">${label}</span>
                <div class="block-gauge" data-key="${sliderKey}" data-min="${min}" data-max="${max}">
                    ${this.renderBlockGaugeItems(sliderKey, sliderValue, min, max)}
                </div>
            </div>
            ${this.renderToggle(checkLabel, checkKey, checkValue)}
        `;
    },

    renderBlockGaugeItems(key, value, min, max, isSpriteSpeed = false) {
        let mappedValue;
        // sprite 速度ゲージのみ非線形マッピング（花揺れ等の低速域を確保）
        if (isSpriteSpeed) {
            mappedValue = SpriteUtils.speedToGaugeLevel(value);
        } else if (key === 'jumpPower') {
            // jumpPower も非線形マッピング（タイル到達数で均等化）
            mappedValue = SpriteUtils.jumpToGaugeLevel(value);
        } else {
            const range = max - min;
            mappedValue = Math.round(((value - min) / range) * 4) + 1;
            mappedValue = Math.max(1, Math.min(5, mappedValue));
        }

        let blocks = '';
        for (let i = 1; i <= 5; i++) {
            const active = i <= mappedValue ? 'active' : '';
            blocks += `<span class="block-gauge-item ${active}" data-key="${key}" data-index="${i}"></span>`;
        }
        return blocks;
    },

    renderToggle(label, key, value) {
        // トグルはゲージ列に配置し、右にラベル
        return `
            <div class="param-row param-row-toggle">
                <span class="param-label"></span>
                <label class="toggle-switch">
                    <input type="checkbox" data-key="${key}" ${value ? 'checked' : ''}>
                    <span class="toggle-slider"></span>
                    <span class="toggle-label">${label}</span>
                </label>
            </div>
        `;
    },

    // 「キャラクターが通れる」トグル＋耐久性スライダー（巣穴・通常ブロック共通）
    // 通れる(collision:false)ときは破壊されないため耐久性は無視され、スライダーを隠す
    renderPassableAndLife(config) {
        let html = this.renderToggle(this.t('U252'), 'passable', config.collision === false);
        if (config.collision !== false) {
            html += this.renderSlider(this.t('U253'), 'life', config.life ?? -1, -1, 10);
        }
        return html;
    },

    // ピクセル単位の実スライダー（射程距離用）
    renderRangeSlider(label, key, value, min, max) {
        return `
            <div class="param-row param-row-range">
                <span class="param-label">${label}</span>
                <div class="range-slider-container">
                    <input type="range" class="range-slider" data-key="${key}" 
                           min="${min}" max="${max}" value="${value}" step="1">
                    <span class="range-value" data-key="${key}">${value}</span>
                </div>
            </div>
        `;
    },

    renderSoundRow(label, slot) {
        return `
            <div class="sound-reg-row">
                <span class="sound-reg-label">${label}</span>
                <div class="sound-slot" data-slot="${slot}">♪</div>
            </div>
        `;
    },

    initConfigEvents() {
        // 繧ｹ繝励Λ繧､繝医せ繝ｭ繝・ヨ縺ｮ繧ｯ繝ｪ繝・け繧､繝吶Φ繝・
        document.querySelectorAll('.sprite-slot').forEach(slotEl => {
            slotEl.addEventListener('click', () => {
                const slot = slotEl.dataset.slot;
                if (slot) {
                    this.openSpriteSelectPopup(slot);
                }
            });
        });

        // 繧ｹ繝励Λ繧､繝磯溷ｺｦ繧ｹ繝ｩ繧､繝繝ｼ
        document.querySelectorAll('.sprite-speed').forEach(slider => {
            slider.addEventListener('input', (e) => {
                const slot = slider.dataset.slot;
                if (slot && this.editingTemplate?.sprites?.[slot]) {
                    const speed = parseInt(e.target.value);
                    this.editingTemplate.sprites[slot].speed = speed;
                    // 騾溷ｺｦ陦ｨ遉ｺ繧偵Μ繧｢繝ｫ繧ｿ繧､繝譖ｴ譁ｰ
                    const countEl = document.querySelector(`.sprite-count[data-slot="${slot}"]`);
                    if (countEl) {
                        countEl.textContent = speed;
                    }
                    // 繧｢繝九Γ繝ｼ繧ｷ繝ｧ繝ｳ繧偵Μ繧｢繝ｫ繧ｿ繧､繝譖ｴ譁ｰ
                    this.updateConfigAnimations();
                }
            });
        });

        // 繧ｹ繝励Λ繧､繝郁ｨｭ螳壹・蛻晄悄蛹悶・菫ｮ豁｣
        if (this.editingTemplate?.sprites) {
            Object.keys(this.editingTemplate.sprites).forEach(slot => {
                const sprite = this.editingTemplate.sprites[slot];
                // 謾ｻ謦・い繝九Γ繝ｼ繧ｷ繝ｧ繝ｳ縺ｯ繝ｫ繝ｼ繝励＆縺帙↑縺・
                if (slot === 'attack' || slot === 'death') {
                    sprite.loop = false;
                } else if (sprite.loop === undefined) {
                    // 莉悶・繝・ヵ繧ｩ繝ｫ繝医〒繝ｫ繝ｼ繝・
                    sprite.loop = true;
                }
            });
        }

        // 繝代Λ繝｡繝ｼ繧ｿ繧ｹ繝ｩ繧､繝繝ｼ (legacy support)
        document.querySelectorAll('.param-slider').forEach(slider => {
            slider.addEventListener('input', (e) => {
                const key = slider.dataset.key;
                let value = parseInt(e.target.value);

                if (key && this.editingTemplate?.config) {
                    // LIFE險ｭ螳夲ｼ・aterial・峨・0繧ｹ繧ｭ繝・・蟇ｾ蠢・
                    if (key === 'life' && this.editingTemplate.type === 'material') {
                        if (value >= 0) value += 1; // 0莉･荳翫・+1縺励※菫晏ｭ假ｼ・繧偵せ繧ｭ繝・・・・
                    }

                    this.editingTemplate.config[key] = value;
                    // 蛟､陦ｨ遉ｺ繧呈峩譁ｰ
                    const valueEl = document.querySelector(`.param-value[data-key="${key}"]`);
                    if (valueEl) {
                        valueEl.textContent = value === -1 ? '∞' : value;
                    }
                }
            });
        });

        // 繝悶Ο繝・け繧ｲ繝ｼ繧ｸ繧ｯ繝ｪ繝・け
        document.querySelectorAll('.block-gauge-item').forEach(item => {
            item.addEventListener('click', () => {
                const key = item.dataset.key;
                const index = parseInt(item.dataset.index);
                const gaugeContainer = item.closest('.block-gauge');
                const min = parseInt(gaugeContainer.dataset.min);
                const max = parseInt(gaugeContainer.dataset.max);

                // data-type="speed" の場合 (スプライト速度)
                if (gaugeContainer.dataset.type === 'speed') {
                    const slot = gaugeContainer.dataset.slot;
                    if (slot && this.editingTemplate?.sprites?.[slot]) {
                        // 速度マッピング (5段階 → sprite speed値、非線形)
                        const value = SpriteUtils.gaugeLevelToSpeed(index);

                        this.editingTemplate.sprites[slot].speed = value;

                        // ゲージUI更新
                        gaugeContainer.querySelectorAll('.block-gauge-item').forEach((g, i) => {
                            if (i + 1 <= index) {
                                g.classList.add('active');
                            } else {
                                g.classList.remove('active');
                            }
                        });

                        // アニメーション更新
                        this.updateConfigAnimations();
                    }
                    return;
                }

                if (key && this.editingTemplate?.config) {
                    // インデックス(1-5)を実際の値にマッピング
                    let value;
                    if (key === 'life' && min === -1) {
                        // 特殊ケース: 5番目=無敵(-1), 1-4=1-4
                        value = index === 5 ? -1 : index;
                    } else if (key === 'jumpPower') {
                        // jumpPower は非線形マッピング（タイル到達数で均等化）
                        value = SpriteUtils.gaugeLevelToJump(index);
                    } else {
                        // 通常マッピング
                        const range = max - min;
                        value = Math.round(((index - 1) / 4) * range + min);
                    }

                    this.editingTemplate.config[key] = value;

                    // ゲージUIを更新
                    gaugeContainer.querySelectorAll('.block-gauge-item').forEach((g, i) => {
                        if (i + 1 <= index) {
                            g.classList.add('active');
                        } else {
                            g.classList.remove('active');
                        }
                    });

                    // 無限マークの表示切り替え
                    const infinitySpan = gaugeContainer.parentElement.querySelector('.gauge-infinity');
                    if (infinitySpan) {
                        infinitySpan.style.display = (index === 5 && key === 'life' && min === -1) ? 'inline' : 'none';
                    }
                }
            });
        });

        // 繝医げ繝ｫ繧ｹ繧､繝・メ / 繝√ぉ繝・け繝懊ャ繧ｯ繧ｹ
        document.querySelectorAll('.toggle-switch input[type="checkbox"], .param-check-label input[type="checkbox"]').forEach(cb => {
            cb.addEventListener('change', () => {
                const key = cb.dataset.key;
                if (key && this.editingTemplate?.config) {
                    if (key === 'passable') {
                        // 「キャラクターが通れる」ON → 背景(collision:false) / OFF → ブロック(collision:true)
                        this.editingTemplate.config.collision = !cb.checked;
                        // 通れる/通れないで耐久性スライダーの表示が変わるため再描画
                        this.renderConfigContent();
                        this.initConfigEvents();
                    } else {
                        this.editingTemplate.config[key] = cb.checked;
                    }
                }
            });
        });

        // 繝代Λ繝｡繝ｼ繧ｿ繧ｻ繝ｬ繧ｯ繝・
        document.querySelectorAll('.param-select').forEach(select => {
            select.addEventListener('change', () => {
                const key = select.dataset.key;
                if (key && this.editingTemplate?.config) {
                    if (key.startsWith('se') || key === 'spawnerEnemy') {
                        this.editingTemplate.config[key] = parseInt(select.value);
                    } else if (key === 'dropItem') {
                        const v = select.value;
                        this.editingTemplate.config[key] = v === 'none' ? 'none' : parseInt(v);
                    } else {
                        this.editingTemplate.config[key] = select.value;
                    }

                    // 当たり判定ありが前提のギミックに変更された場合、collision=false を強制解除
                    if (key === 'gimmick') {
                        const solidGimmicks = ['moveH', 'moveV', 'fall', 'ladder', 'spring', 'damage', 'door'];
                        if (solidGimmicks.includes(select.value)) {
                            this.editingTemplate.config.collision = true;
                        }
                        // 看板はデフォルトで通り抜け可能にする
                        if (select.value === 'sign') {
                            this.editingTemplate.config.collision = false;
                        }
                    }

                    // itemType縺悟､画峩縺輔ｌ縺溷ｴ蜷医・UI繝ｪ繝輔Ξ繝・す繝･・医Γ繝・そ繝ｼ繧ｸ谺・・陦ｨ遉ｺ/髱櫁｡ｨ遉ｺ・・
                    if (key === 'itemType' || key === 'gimmick' || key === 'move') {
                        this.renderConfigContent();
                        this.initConfigEvents();
                    }
                }
            });
        });

        // 繝代Λ繝｡繝ｼ繧ｿ繝・く繧ｹ繝亥・蜉幢ｼ医う繝ｼ繧ｹ繧ｿ繝ｼ繧ｨ繝・げ繝｡繝・そ繝ｼ繧ｸ縺ｪ縺ｩ・・
        document.querySelectorAll('.param-input').forEach(input => {
            input.addEventListener('input', () => {
                const key = input.dataset.key;
                // メッセージアイテムは漢字不可（ピクセルフォント対応文字のみ）
                if (key === 'easterMessage' || key === 'signMessage') {
                    const filtered = this._filterEasterMessage(input.value);
                    if (filtered !== input.value) {
                        const pos = input.selectionStart - (input.value.length - filtered.length);
                        input.value = filtered;
                        try { input.setSelectionRange(pos, pos); } catch (_) {}
                    }
                }
                if (key && this.editingTemplate?.config) {
                    this.editingTemplate.config[key] = input.value;
                }
            });
        });

        // レンジスライダー（射程距離など）
        document.querySelectorAll('.range-slider').forEach(slider => {
            slider.addEventListener('input', (e) => {
                const key = slider.dataset.key;
                const value = parseInt(e.target.value);
                if (key && this.editingTemplate?.config) {
                    this.editingTemplate.config[key] = value;
                    // 値表示を更新
                    const valueEl = document.querySelector(`.range-value[data-key="${key}"]`);
                    if (valueEl) {
                        valueEl.textContent = value;
                    }
                }
            });
        });

        // 巣穴スポナー敵プレビュー
        this.updateSpawnerEnemyPreview();
        const spawnerSelect = document.querySelector('.param-select[data-key="spawnerEnemy"]');
        if (spawnerSelect) {
            spawnerSelect.addEventListener('change', () => this.updateSpawnerEnemyPreview());
        }

        // ドロップアイテムプレビュー
        this.updateDropItemPreview();
        const dropItemSelect = document.querySelector('.param-select[data-key="dropItem"]');
        if (dropItemSelect) {
            dropItemSelect.addEventListener('change', () => this.updateDropItemPreview());
        }

        // 繧｢繝九Γ繝ｼ繧ｷ繝ｧ繝ｳ繧貞・譛溷喧
        this.updateConfigAnimations();
    },

    updateDropItemPreview() {
        const canvas = document.querySelector('.drop-item-preview');
        if (!canvas) return;
        const select = document.querySelector('.param-select[data-key="dropItem"]');
        if (!select) return;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, 16, 16);
        if (select.value === 'none') return;
        const templateIdx = parseInt(select.value);
        const template = (App.projectData.templates || [])[templateIdx];
        const spriteIdx = template?.sprites?.idle?.frames?.[0] ?? template?.sprites?.main?.frames?.[0];
        const sprite = spriteIdx !== undefined ? App.projectData.sprites[spriteIdx] : null;
        if (sprite) {
            this.renderSpriteToMiniCanvas(sprite, canvas, this.getBackgroundColor());
        }
    },

    updateSpawnerEnemyPreview() {
        const canvas = document.querySelector('.spawner-enemy-preview');
        if (!canvas) return;
        const select = document.querySelector('.param-select[data-key="spawnerEnemy"]');
        if (!select) return;
        const templateIdx = parseInt(select.value);
        const template = (App.projectData.templates || [])[templateIdx];
        const spriteIdx = template?.sprites?.idle?.frames?.[0];
        const sprite = spriteIdx !== undefined ? App.projectData.sprites[spriteIdx] : null;
        if (sprite) {
            this.renderSpriteToMiniCanvas(sprite, canvas, this.getBackgroundColor());
        } else {
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, 16, 16);
        }
    },

    // 險ｭ螳壹ヱ繝阪Ν蜀・・繧｢繝九Γ繝ｼ繧ｷ繝ｧ繝ｳ繧呈峩譁ｰ
    updateConfigAnimations() {
        // 譌｢蟄倥・繧｢繝九Γ繝ｼ繧ｷ繝ｧ繝ｳ繧ｿ繧､繝槭・繧偵け繝ｪ繧｢
        if (this.configAnimationIntervals) {
            this.configAnimationIntervals.forEach(id => clearInterval(id));
        }
        this.configAnimationIntervals = [];

        // 繧ｹ繝励Λ繧､繝医ｒ繧ｭ繝｣繝ｳ繝舌せ縺ｫ謠冗判・医い繝九Γ繝ｼ繧ｷ繝ｧ繝ｳ繧ょｯｾ蠢懶ｼ・
        document.querySelectorAll('.sprite-slot').forEach(slotEl => {
            const slot = slotEl.dataset.slot;
            const canvas = slotEl.querySelector('canvas');
            if (!canvas || !slot) return;

            const spriteData = this.editingTemplate?.sprites?.[slot];
            const frames = spriteData?.frames || [];
            const speed = spriteData?.speed ?? 4;

            if (frames.length === 0) return;

            // 蛻晄悄繝輔Ξ繝ｼ繝謠冗判
            const firstSprite = App.projectData.sprites[frames[0]];
            if (firstSprite) {
                this.renderSpriteToMiniCanvas(firstSprite, canvas, this.getBackgroundColor());
            }

            // 隍・焚繝輔Ξ繝ｼ繝縺ｮ蝣ｴ蜷医・繧｢繝九Γ繝ｼ繧ｷ繝ｧ繝ｳ
            if (frames.length > 1) {
                let frameIndex = 0;
                const animInterval = setInterval(() => {
                    // 繝代ロ繝ｫ縺碁哩縺倥ｉ繧後◆繧峨い繝九Γ蛛懈ｭ｢
                    if (!this.isConfigOpen) {
                        clearInterval(animInterval);
                        return;
                    }
                    frameIndex = (frameIndex + 1) % frames.length;
                    const sprite = App.projectData.sprites[frames[frameIndex]];
                    if (sprite) {
                        this.renderSpriteToMiniCanvas(sprite, canvas, this.getBackgroundColor());
                    }
                }, SpriteUtils.getFrameIntervalMs(speed));
                this.configAnimationIntervals.push(animInterval);
            }
        });
    },

    // ========== BGM選択ポップアップ ==========
    openBgmSelectPopup() {
        const popup = document.getElementById('bgm-select-popup');
        const list = document.getElementById('bgm-select-list');
        if (!popup || !list) return;

        // BGM一覧を取得
        const songs = App.projectData.songs || [];
        const currentValue = App.projectData.stage?.bgm?.[this.selectedBgmType] || '';

        let html = `
            <div class="se-select-item ${currentValue === '' ? 'current' : ''}" data-bgm-index="">
                <span class="se-name">なし</span>
            </div>
        `;
        songs.forEach((song, idx) => {
            const isCurrent = currentValue === String(idx) ? 'current' : '';
            html += `
                <div class="se-select-item ${isCurrent}" data-bgm-index="${idx}">
                    <span class="se-name">${song.name || `BGM ${idx + 1}`}</span>
                    <button class="se-preview-btn" data-bgm-index="${idx}">▶</button>
                </div>
            `;
        });

        list.innerHTML = html;

        // タッチイベント伝播停止
        list.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
        list.addEventListener('touchmove', (e) => e.stopPropagation(), { passive: true });

        // アイテムクリックで選択
        list.querySelectorAll('.se-select-item').forEach(item => {
            item.addEventListener('click', (e) => {
                if (e.target.classList.contains('se-preview-btn')) return;

                const idx = item.dataset.bgmIndex;
                this.confirmBgmSelection(idx);
            });
        });

        // プレビューボタン
        list.querySelectorAll('.se-preview-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const idx = parseInt(btn.dataset.bgmIndex);
                this.playBgmPreview(idx);
            });
        });

        popup.classList.remove('hidden');
    },

    confirmBgmSelection(idx) {
        if (!App.projectData.stage.bgm) App.projectData.stage.bgm = {};
        App.projectData.stage.bgm[this.selectedBgmType] = idx;

        // ボタンテキストを更新
        const btn = document.getElementById(`bgm-${this.selectedBgmType}-btn`);
        if (btn) {
            if (idx === '') {
                btn.textContent = 'なし';
            } else {
                const song = App.projectData.songs?.[parseInt(idx)];
                btn.textContent = song?.name || `BGM ${parseInt(idx) + 1}`;
            }
        }

        document.getElementById('bgm-select-popup').classList.add('hidden');
        this.stopBgmPreview();
    },

    playBgmPreview(idx) {
        // 既に同じ曲をプレビュー中の場合は停止して終了
        if (this.bgmPreviewPlaying && this.bgmPreviewIdx === idx) {
            this.stopBgmPreview();
            return;
        }

        this.stopBgmPreview();
        if (typeof SoundEditor !== 'undefined' && App.projectData.songs?.[idx]) {
            SoundEditor.selectSong(idx);
            SoundEditor.play();
            this.bgmPreviewPlaying = true;
            this.bgmPreviewIdx = idx;

            // UI更新
            const btn = document.querySelector(`#bgm-select-popup .se-preview-btn[data-bgm-index="${idx}"]`);
            if (btn) {
                btn.textContent = '■';
                btn.classList.add('playing');
            }
        }
    },

    stopBgmPreview() {
        if (this.bgmPreviewPlaying && typeof SoundEditor !== 'undefined') {
            SoundEditor.stop();
            this.bgmPreviewPlaying = false;
            this.bgmPreviewIdx = null;
        }
        // UIリセット
        const popup = document.getElementById('bgm-select-popup');
        if (popup) {
            popup.querySelectorAll('.se-preview-btn').forEach(btn => {
                btn.textContent = '▶';
                btn.classList.remove('playing');
            });
        }
    },

    // ========== ステージ効果音選択ポップアップ ==========
    openStageSeSelectPopup(category, key) {
        const popup = document.getElementById('se-select-popup');
        const list = popup?.querySelector('.se-select-list');
        if (!popup || !list) return;

        this._stageSeSelecting = { category, key };
        const sounds = App.projectData?.sounds || [];
        const currentType = App.projectData?.stage?.se?.[category]?.[key];

        let html = `
            <div class="se-select-item ${!currentType ? 'current' : ''}" data-se-type="">
                <span class="se-name">${this.t('U220') || 'なし'}</span>
            </div>
        `;
        sounds.forEach((se, idx) => {
            const isCurrent = currentType === se.type ? 'current' : '';
            html += `
                <div class="se-select-item ${isCurrent}" data-se-type="${se.type}" data-se-index="${idx}">
                    <span class="se-name">${this.getSeName ? this.getSeName(se) : (se.name || `SE ${idx}`)}</span>
                    <button class="se-preview-btn" data-se-index="${idx}">▶</button>
                </div>
            `;
        });
        list.innerHTML = html;

        list.querySelectorAll('.se-select-item').forEach(item => {
            item.addEventListener('click', (e) => {
                if (e.target.classList.contains('se-preview-btn')) return;
                const type = item.dataset.seType || null;
                this.confirmStageSeSelection(type);
            });
        });

        list.querySelectorAll('.se-preview-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const idx = parseInt(btn.dataset.seIndex);
                if (idx >= 0) this.playSePreview(idx);
            });
        });

        // 背景クリックで閉じる
        popup.addEventListener('click', (e) => {
            if (e.target === popup) {
                popup.classList.add('hidden');
                this._stageSeSelecting = null;
            }
        }, { once: true });

        popup.classList.remove('hidden');
    },

    confirmStageSeSelection(type) {
        const sel = this._stageSeSelecting;
        if (!sel) return;
        App.projectData.stage.se[sel.category][sel.key] = type || null;

        // 対応ボタンのラベルを更新
        const btn = document.querySelector(`.stage-se-btn[data-se-category="${sel.category}"][data-se-key="${sel.key}"]`);
        if (btn) {
            const sounds = App.projectData.sounds || [];
            if (!type) {
                btn.textContent = (App.currentLang === 'ENG') ? 'None' : 'なし';
            } else {
                const s = sounds.find(x => x.type === type);
                btn.textContent = s?.name || type;
            }
        }

        document.getElementById('se-select-popup')?.classList.add('hidden');
        this._stageSeSelecting = null;
    },

    // ========== スプライト選択モーダル ==========
    initSpriteSelectPopup() {
        const cancelBtn = document.getElementById('sprite-select-cancel');
        const doneBtn = document.getElementById('sprite-select-done');

        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => this.closeSpriteSelectPopup());
        }

        if (doneBtn) {
            doneBtn.addEventListener('click', () => this.confirmSpriteSelection());
        }
    },

    currentSelectingSlot: null,
    selectedSpriteOrder: [],

    openSpriteSelectPopup(slot) {
        const popup = document.getElementById('sprite-select-popup');
        const list = document.getElementById('sprite-select-list');
        if (!popup || !list) return;

        this.currentSelectingSlot = slot;
        this.selectedSpriteOrder = [...(this.editingTemplate?.sprites?.[slot]?.frames || [])];

        // 閭梧勹濶ｲ繧貞虚逧・↓蜿門ｾ・
        const bgColor = App.projectData.stage?.bgColor || App.projectData.stage?.backgroundColor || '#3CBCFC';

        // 繧ｹ繝励Λ繧､繝井ｸ隕ｧ繧呈ｨｪ繧ｹ繧ｯ繝ｭ繝ｼ繝ｫ蠖｢蠑上〒陦ｨ遉ｺ
        list.innerHTML = '';
        App.projectData.sprites.forEach((sprite, index) => {
            const item = document.createElement('div');
            item.className = 'sprite-select-item';
            item.style.backgroundColor = bgColor; // 蜍慕噪閭梧勹濶ｲ
            const orderIndex = this.selectedSpriteOrder.indexOf(index);
            if (orderIndex >= 0) {
                item.classList.add('selected');
                const orderNum = document.createElement('span');
                orderNum.className = 'sprite-select-order';
                orderNum.textContent = orderIndex + 1;
                item.appendChild(orderNum);
            }

            const canvas = document.createElement('canvas');
            canvas.width = 16;
            canvas.height = 16;
            this.renderSpriteToMiniCanvas(sprite, canvas, bgColor);
            item.appendChild(canvas);

            item.addEventListener('click', () => this.toggleSpriteSelection(index, item));
            list.appendChild(item);
        });

        popup.classList.remove('hidden');
    },

    toggleSpriteSelection(spriteIndex, itemEl) {
        const orderIndex = this.selectedSpriteOrder.indexOf(spriteIndex);
        if (orderIndex >= 0) {
            // 驕ｸ謚櫁ｧ｣髯､
            this.selectedSpriteOrder.splice(orderIndex, 1);
            itemEl.classList.remove('selected');
            const orderNum = itemEl.querySelector('.sprite-select-order');
            if (orderNum) orderNum.remove();
        } else {
            // 驕ｸ謚櫁ｿｽ蜉
            this.selectedSpriteOrder.push(spriteIndex);
            itemEl.classList.add('selected');
            const orderNum = document.createElement('span');
            orderNum.className = 'sprite-select-order';
            orderNum.textContent = this.selectedSpriteOrder.length;
            itemEl.appendChild(orderNum);
        }

        // 鬆・分陦ｨ遉ｺ繧呈峩譁ｰ
        this.updateSpriteSelectionOrder();
    },

    updateSpriteSelectionOrder() {
        const list = document.getElementById('sprite-select-list');
        if (!list) return;

        list.querySelectorAll('.sprite-select-item').forEach(item => {
            const canvas = item.querySelector('canvas');
            if (!canvas) return;
            // canvas縺九ｉsprite index繧貞叙蠕励☆繧区婿豕輔′縺ｪ縺・◆繧√・・分縺縺第峩譁ｰ
        });
    },

    closeSpriteSelectPopup() {
        const popup = document.getElementById('sprite-select-popup');
        if (popup) {
            popup.classList.add('hidden');
        }
        this.currentSelectingSlot = null;
        this.selectedSpriteOrder = [];
    },

    confirmSpriteSelection() {
        if (this.currentSelectingSlot && this.editingTemplate) {
            if (!this.editingTemplate.sprites[this.currentSelectingSlot]) {
                this.editingTemplate.sprites[this.currentSelectingSlot] = { frames: [], speed: 4, loop: true };
            }
            this.editingTemplate.sprites[this.currentSelectingSlot].frames = [...this.selectedSpriteOrder];
            this.renderConfigContent();
        }
        this.closeSpriteSelectPopup();
    },

    // ========== テンプレート管理（StageTemplateManager に委譲）==========
    saveTemplate() {
        if (this.templateManager) this.templateManager.saveTemplate();
    },

    initTemplateList() {
        if (this.templateManager) this.templateManager.initTemplateList();
    },

    deleteTemplate(index, needConfirm = true) {
        if (this.templateManager) this.templateManager.deleteTemplate(index, needConfirm);
    },

    duplicateTemplate(index) {
        if (this.templateManager) this.templateManager.duplicateTemplate(index);
    },

    updateMapTemplateReferences(action, index) {
        if (this.templateManager) this.templateManager.updateMapTemplateReferences(action, index);
    },

    stopAutoScroll() {
        if (this.templateManager) this.templateManager.stopAutoScroll();
    },

    startAutoScroll(dx, dy) {
        if (this.templateManager) this.templateManager.startAutoScroll(dx, dy);
    },

    // ========== キャンバス ==========

    // Canvas Input delegation wrappers (StageCanvasInput)
    initCanvasEvents() {
        if (this.canvasInput) this.canvasInput.attach();
    },

    floodFill(startX, startY, targetValue, newValue) {
        if (this.canvasInput) this.canvasInput.floodFill(startX, startY, targetValue, newValue);
    },

    // Canvas Input method wrappers
    getTileFromEvent(e) {
        return this.canvasInput ? this.canvasInput.getTileFromEvent(e) : { x: 0, y: 0 };
    },

    isPointInSelection(x, y) {
        return this.canvasInput ? this.canvasInput.isPointInSelection(x, y) : false;
    },

    startSelectionMode() {
        if (this.canvasInput) this.canvasInput.startSelectionMode();
    },

    cancelSelectionMode() {
        if (this.canvasInput) this.canvasInput.cancelSelectionMode();
    },

    copySelection() {
        if (this.canvasInput) this.canvasInput.copySelection();
    },

    pasteTiles() {
        if (this.canvasInput) this.canvasInput.pasteTiles();
    },

    confirmPaste() {
        if (this.canvasInput) this.canvasInput.confirmPaste();
    },

    flipVertical() {
        if (this.canvasInput) this.canvasInput.flipVertical();
    },

    flipHorizontal() {
        if (this.canvasInput) this.canvasInput.flipHorizontal();
    },

    processPixel(e) {
        if (this.canvasInput) this.canvasInput.processPixel(e);
    },

    eraseSelection() {
        if (this.canvasInput) this.canvasInput.eraseSelection();
    },


    resize() {
        const container = document.getElementById('stage-canvas-area');
        if (!container || !this.canvas) return;

        // キャンバスは常に16x16タイル・20px固定ビューポート（ズーム倍率を乗算）
        const baseTileSize = 20;
        this.tileSize = baseTileSize * (this.zoomScale || 1);
        const canvasSize = 320;

        this.canvas.width = canvasSize;
        this.canvas.height = canvasSize;
        this.canvas.style.width = canvasSize + 'px';
        this.canvas.style.height = canvasSize + 'px';

        this.render();
    },

    // 最大スクロール量 {x, y}。canvasScrollX/Y の下限 = -maxX, 上限 = 0
    getMaxScroll() {
        const stage = App.projectData?.stage;
        if (!stage) return { x: 0, y: 0 };
        return {
            x: Math.max(0, stage.width * this.tileSize - this.canvas.width),
            y: Math.max(0, stage.height * this.tileSize - this.canvas.height)
        };
    },

    // ズーム適用（centerX/Yはcanvas内のスクリーン座標。省略時は中央）
    setZoom(newScale, centerX, centerY) {
        const clamped = Math.max(this.MIN_ZOOM, Math.min(this.MAX_ZOOM, Math.round(newScale)));
        if (clamped === this.zoomScale) return;

        const cx = (centerX ?? this.canvas.width / 2);
        const cy = (centerY ?? this.canvas.height / 2);
        const oldTileSize = this.tileSize;
        const newTileSize = 20 * clamped;

        if (!Number.isFinite(this.canvasScrollX)) this.canvasScrollX = 0;
        if (!Number.isFinite(this.canvasScrollY)) this.canvasScrollY = 0;

        // ズーム中心のステージ座標を固定
        const ratio = newTileSize / oldTileSize;
        let newScrollX = cx - (cx - this.canvasScrollX) * ratio;
        let newScrollY = cy - (cy - this.canvasScrollY) * ratio;

        this.zoomScale = clamped;
        this.tileSize = newTileSize;
        const max = this.getMaxScroll();
        this.canvasScrollX = Math.max(-max.x, Math.min(0, newScrollX));
        this.canvasScrollY = Math.max(-max.y, Math.min(0, newScrollY));
        this.render();
    },


    // ========== 描画（StageRenderer に委譲）==========
    render() {
        if (!this.canvas || !this.ctx || !this.renderer) return;
        if (App.currentScreen !== 'stage') return;
        this.renderer.render({
            canvas:          this.canvas,
            ctx:             this.ctx,
            tileSize:        this.tileSize,
            stage:           App.projectData.stage,
            sprites:         App.projectData.sprites,
            templates:       App.projectData.templates || [],
            palette:         App.nesPalette,
            bgColor:         this.getBackgroundColor(),
            scrollX:         this.canvasScrollX || 0,
            scrollY:         this.canvasScrollY || 0,
            selectionMode:   this.selectionMode,
            selectionStart:  this.selectionStart,
            selectionEnd:    this.selectionEnd,
            isSelecting:     this.isSelecting,
            isFloating:      this.isFloating,
            floatingData:    this.floatingData,
            floatingEntities: this.floatingEntities,
            floatingPos:     this.floatingPos,
            pasteMode:       this.pasteMode,
            pasteData:       this.pasteData,
            pasteOffset:     this.pasteOffset,
        });
    },

    renderSpriteToMiniCanvas(sprite, canvas, bgColor = '#3CBCFC') {
        if (this.renderer) this.renderer.renderSpriteToMiniCanvas(sprite, canvas, bgColor);
    },

    // collision:false の material は bg レイヤーへ、それ以外は fg レイヤーへ振り分ける
    // ただし巣穴(spawner)は collision:false でも fg 固定（初期化・判定が fg のみを走査するため）
    _getTargetLayer(templateIdx) {
        const tmpl = App.projectData.templates?.[templateIdx];
        if (tmpl?.type === 'material' && tmpl.config?.gimmick === 'spawner') return 'fg';
        if (tmpl?.type === 'material' && tmpl.config?.gimmick === 'sign') return 'fg';
        if (tmpl?.type === 'material' && tmpl.config?.collision === false) return 'bg';
        return 'fg';
    },

    // ========== UNDO讖溯・ ==========
    saveToHistory() {
        // 繝・ヰ繧ｦ繝ｳ繧ｹ・・00ms莉･蜀・・騾｣邯壼他縺ｳ蜃ｺ縺励ｒ辟｡隕厄ｼ・
        const now = Date.now();
        if (this.lastSaveTime && now - this.lastSaveTime < 100) {
            return;
        }
        this.lastSaveTime = now;

        const stage = App.projectData.stage;
        const snapshot = {
            bg: stage.layers.bg.map(row => [...row]),
            fg: stage.layers.fg.map(row => [...row]),
            entities: stage.entities ? JSON.parse(JSON.stringify(stage.entities)) : []
        };

        this.undoHistory.push(snapshot);

        // 螻･豁ｴ縺悟､壹☆縺弱ｋ蝣ｴ蜷医・蜿､縺・ｂ縺ｮ繧貞炎髯､
        if (this.undoHistory.length > this.maxUndoHistory) {
            this.undoHistory.shift();
        }
    },

    undo() {
        if (this.undoHistory.length === 0) {
            console.log('No undo history');
            return;
        }

        const snapshot = this.undoHistory.pop();
        const stage = App.projectData.stage;

        // スナップショットを復元
        if (snapshot.bg) stage.layers.bg = snapshot.bg;
        stage.layers.fg = snapshot.fg;
        stage.entities = snapshot.entities || [];

        this.render();
        console.log('Undo applied');
    },

    clearAllTiles() {
        if (!confirm('すべてのタイルを削除しますか？')) {
            return;
        }

        this.saveToHistory();

        const stage = App.projectData.stage;
        for (let y = 0; y < stage.height; y++) {
            for (let x = 0; x < stage.width; x++) {
                stage.layers.fg[y][x] = -1;
                stage.layers.bg[y][x] = -1;
            }
        }

        this.render();
        console.log('All tiles cleared');
    },

    // Stage Settings delegation wrappers
    initStageSettings() {
        if (this.stageSettings) this.stageSettings.initStageSettings();
    },

    updateStageSettingsUI(preserveFormState = false) {
        if (this.stageSettings) this.stageSettings.updateStageSettingsUI(preserveFormState);
    },

    updateBgmSelects() {
        if (this.stageSettings) this.stageSettings.updateBgmSelects();
    },

    resizeStage(newWidth, newHeight) {
        if (this.stageSettings) this.stageSettings.resizeStage(newWidth, newHeight);
    },

    openBgColorPicker() {
        if (this.stageSettings) this.stageSettings.openBgColorPicker();
    },

    playSePreview(seIndex) {
        if (this.stageSettings) this.stageSettings.playSePreview(seIndex);
    },

    // ========== 繧ｹ繝・・繧ｸ險ｭ螳壹ヱ繝阪Ν ==========

    floatSelection() {
        if (!this.selectionStart || !this.selectionEnd) return;
        const x1 = Math.min(this.selectionStart.x, this.selectionEnd.x);
        const y1 = Math.min(this.selectionStart.y, this.selectionEnd.y);
        const x2 = Math.max(this.selectionStart.x, this.selectionEnd.x);
        const y2 = Math.max(this.selectionStart.y, this.selectionEnd.y);
        const w = x2 - x1 + 1;
        const h = y2 - y1 + 1;

        const stage = App.projectData.stage;
        const layer = stage.layers.fg;
        if (!stage.entities) stage.entities = [];

        // 1. Tiles processing
        const floatingData = [];

        for (let y = 0; y < h; y++) {
            const row = [];
            for (let x = 0; x < w; x++) {
                const ty = y + y1;
                const tx = x + x1;
                if (layer[ty] && typeof layer[ty][tx] !== 'undefined') {
                    row.push(layer[ty][tx]);
                    layer[ty][tx] = -1; // Clear
                } else {
                    row.push(-1);
                }
            }
            floatingData.push(row);
        }

        // 2. Entities processing
        const floatingEntities = [];
        const entitiesToRemove = [];

        stage.entities.forEach((e, index) => {
            if (e.x >= x1 && e.x <= x2 && e.y >= y1 && e.y <= y2) {
                floatingEntities.push({
                    ...e,
                    relX: e.x - x1,
                    relY: e.y - y1
                });
                entitiesToRemove.push(index);
            }
        });

        // Remove from stage (sort descending)
        entitiesToRemove.sort((a, b) => b - a).forEach(idx => stage.entities.splice(idx, 1));

        this.floatingData = floatingData;
        this.floatingEntities = floatingEntities;
        this.floatingPos = { x: x1, y: y1 };
        this.isFloating = true;
    },

    commitFloatingData() {
        if (!this.isFloating || !this.floatingData) return;
        const stage = App.projectData.stage;
        const layer = stage.layers.fg;

        // 1. Tiles commit
        const h = this.floatingData.length;
        const w = this.floatingData[0].length;

        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const val = this.floatingData[y][x];
                const ty = this.floatingPos.y + y;
                const tx = this.floatingPos.x + x;

                if (ty >= 0 && ty < stage.height && tx >= 0 && tx < stage.width) {
                    layer[ty][tx] = val;
                }
            }
        }

        // 2. Entities commit
        if (this.floatingEntities) {
            if (!stage.entities) stage.entities = [];
            this.floatingEntities.forEach(fe => {
                const { relX, relY, ...entityData } = fe;
                stage.entities.push({
                    ...entityData,
                    x: this.floatingPos.x + relX,
                    y: this.floatingPos.y + relY
                });
            });
        }

        this.isFloating = false;
        this.floatingData = null;
        this.floatingEntities = null;
        this.render();
    },

    getTemplateSize(templateIdx) {
        const tmpl = (App.projectData.templates && App.projectData.templates[templateIdx]) || null;
        if (!tmpl) return 1;
        const spriteIdx = tmpl.sprites?.idle?.frames?.[0] ?? tmpl.sprites?.main?.frames?.[0];
        const sprite = App.projectData.sprites[spriteIdx];
        return sprite?.size || 1;
    },

    flipData(data, axis) {
        if (!data || !data.tiles || data.tiles.length === 0) return;
        const tiles = data.tiles;
        const h = tiles.length;
        const w = tiles[0].length;

        const items = [];
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const id = tiles[y][x];
                if (id >= 100) {
                    items.push({ id, x, y, size: this.getTemplateSize(id - 100) });
                } else if (id >= 0) {
                    items.push({ id, x, y, size: 1 });
                }
            }
        }

        const newTiles = Array.from({ length: h }, () => Array(w).fill(-1));
        items.forEach(item => {
            let nx = item.x, ny = item.y;
            if (axis === 'h') nx = (w - item.size) - item.x;
            else ny = (h - item.size) - item.y;

            if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
                TileFootprint.place(newTiles, nx, ny, item.size, item.id, w, h);
            }
        });
        data.tiles = newTiles;

        if (data.entities) {
            data.entities.forEach(e => {
                const size = this.getTemplateSize(e.templateId);
                const s = (size === 2) ? 2 : 1;
                if (axis === 'h') e.relX = (w - s) - e.relX;
                else e.relY = (h - s) - e.relY;
            });
        }
    }
};

