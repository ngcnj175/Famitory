/**
 * PixelGameKit - ゲーム描画エンジン
 * GameEngine の renderGameScreen, renderLayer, renderLayerFiltered, renderSprite を担当
 */

const _ANIM_SLOT_NAMES = ['idle', 'main', 'walk', 'jump', 'attack', 'shot', 'life'];

class GameRenderer {
    constructor(owner) {
        this.owner = owner; // GameEngine reference
        this._spriteCache = new Map();
        this._whiteSpriteCache = new Map();
    }

    clearSpriteCache() {
        this._spriteCache.clear();
        this._whiteSpriteCache.clear();
    }

    _getCachedSpriteCanvas(sprite, palette) {
        if (this._spriteCache.has(sprite)) return this._spriteCache.get(sprite);
        const dim = sprite.size === 2 ? 32 : 16;
        const data = sprite.data;
        const oc = new OffscreenCanvas(dim, dim);
        const ctx = oc.getContext('2d');
        for (let py = 0; py < dim; py++) {
            for (let px = 0; px < dim; px++) {
                const ci = data[py]?.[px] ?? -1;
                if (ci >= 0) {
                    ctx.fillStyle = palette[ci];
                    ctx.fillRect(px, py, 1, 1);
                }
            }
        }
        this._spriteCache.set(sprite, oc);
        return oc;
    }

    _getCachedWhiteSpriteCanvas(sprite) {
        if (this._whiteSpriteCache.has(sprite)) return this._whiteSpriteCache.get(sprite);
        const dim = sprite.size === 2 ? 32 : 16;
        const data = sprite.data;
        const oc = new OffscreenCanvas(dim, dim);
        const ctx = oc.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        for (let py = 0; py < dim; py++) {
            for (let px = 0; px < dim; px++) {
                if ((data[py]?.[px] ?? -1) >= 0) ctx.fillRect(px, py, 1, 1);
            }
        }
        this._whiteSpriteCache.set(sprite, oc);
        return oc;
    }

    // ========== アニメーションヘルパー ==========

    // spriteSlots から最初の有効スロットの { frames, speed } を返す
    // preferredSlot が指定されていれば優先して使用する
    _resolveAnimSlot(spriteSlots, preferredSlot = null) {
        if (preferredSlot) {
            const slot = spriteSlots[preferredSlot];
            if (slot?.frames?.length > 0) return { frames: slot.frames, speed: slot.speed ?? 4 };
        }
        for (const name of _ANIM_SLOT_NAMES) {
            const slot = spriteSlots[name];
            if (slot?.frames?.length > 0) return { frames: slot.frames, speed: slot.speed ?? 4 };
        }
        return { frames: [], speed: 4 };
    }

    // frames・speed・tick からスプライトインデックスを返す
    // clamp=true の場合はループしない（melee用）
    _getAnimSpriteIdx(frames, speed, tick, clamp = false) {
        if (frames.length === 0) return -1;
        if (frames.length === 1) return frames[0];
        const interval = Math.max(1, Math.floor(60 / speed));
        if (clamp) return frames[Math.min(Math.floor(tick / interval), frames.length - 1)];
        return frames[Math.floor(tick / interval) % frames.length];
    }

    _fillTextWithShadow(ctx, text, x, y, color = '#ffffff') {
        ctx.fillStyle = '#000000';
        ctx.fillText(text, x + 2, y + 2);
        ctx.fillStyle = color;
        ctx.fillText(text, x, y);
    }

    // ========== メイン描画処理 ==========
    renderGameScreen() {
        if (!this.owner.player) return;

        // 背景色
        const bgColor = App.projectData.stage.bgColor || App.projectData.stage.backgroundColor || '#3CBCFC';
        this.owner.ctx.fillStyle = bgColor;
        this.owner.ctx.fillRect(0, 0, this.owner.canvas.width, this.owner.canvas.height);

        // ステージ情報を取得（共通で使用）
        const stage = this.owner.stageData || App.projectData.stage;

        const camX = this.owner.camera.x;
        const camY = this.owner.camera.y;
        const viewTilesX = Math.ceil(this.owner.canvas.width / this.owner.TILE_SIZE) + 1;
        const viewTilesY = Math.ceil(this.owner.canvas.height / this.owner.TILE_SIZE) + 1;
        const startX = Math.floor(camX);
        const startY = Math.floor(camY);
        const endX = startX + viewTilesX;
        const endY = startY + viewTilesY;
        const palette = App.nesPalette;

        // 1. 背景レイヤー (BG) ※破壊済みチェックなし（bgは破壊対象外）
        if (stage.layers.bg) {
            this.renderLayer(stage.layers.bg, startX, startY, endX, endY, false);
        }

        // ギミックブロック位置セット（renderLayerFiltered で2回使うため1度だけ構築）
        const gimmickPositions = new Set();
        if (this.owner.gimmickBlocks) {
            this.owner.gimmickBlocks.forEach(b => gimmickPositions.add(`${b.tileX},${b.tileY}`));
        }

        // 2. FGレイヤー (装飾用・当たり判定なしのブロック)
        // 当たり判定ありのブロックは後で描画
        if (stage.layers.fg) {
            this.renderLayerFiltered(stage.layers.fg, startX, startY, endX, endY, false, gimmickPositions); // collision=false のみ
        }

        // 2.5 ギミックブロック（動くブロック）をプレイヤーやアイテムの奥（背景寄り）で描画
        if (this.owner.gimmickBlocks) {
            this.owner.gimmickBlocks.forEach(block => {
                if (block.template && block.templateIdx !== undefined) {
                    // 落下直前の震え演出（1px相当の横ランダムオフセット）
                    const shakeX = block.state === 'shaking' ? (Math.random() - 0.5) * 0.125 : 0;
                    this.renderProjectileOrItem({
                        x: block.x + shakeX, y: block.y,
                        facingRight: true,
                        templateIdx: block.templateIdx
                    });
                }
            });
        }

        // 3. アイテム (blocksの後ろにある場合は隠す)
        this.owner.items.forEach(item => {
            if (item.collected) return;

            // ブロックで隠れているかチェック（取得可否と同じ遮蔽物判定を共有）
            const isHidden = !!stage.layers.bg && this.owner.isItemOccluded(item);

            if (!isHidden) {
                this.renderProjectileOrItem(item);
            }
        });

        // 3.5. プロジェクタイル (武器をプレイヤー/敵の奥に描画) - 近接と回転以外
        this.owner.projectiles.forEach(proj => {
            if (proj.shotType !== 'melee' && proj.shotType !== 'orbit') {
                this.renderProjectileOrItem(proj);
            }
        });

        // 4. エネミー（chase・空中zigzag・死亡中を除く）
        this.owner.enemies.forEach(enemy => {
            if (!enemy.isDying && enemy.behavior !== 'chase' && !(enemy.behavior === 'zigzag' && enemy.isAerial)) this._renderEnemyIfVisible(enemy);
        });

        // 5. プレイヤー（クリア演出中はFGレイヤー後に描画するためスキップ、死亡落下中もスキップ）
        if (this.owner.player && !(this.owner.player.isDead && this.owner.player.isDying) && this.owner.titleState !== 'clear') {
            this.owner.player.render(this.owner.ctx, this.owner.TILE_SIZE, this.owner.camera);
        }

        // 6. FGレイヤー (当たり判定ありのブロック - プレイヤー/敵より手前)
        if (stage.layers.fg) {
            this.renderLayerFiltered(stage.layers.fg, startX, startY, endX, endY, true, gimmickPositions); // collision=true のみ
        }

        // 6.5. chase敵・空中zigzag敵（FGブロックより前面）
        this.owner.enemies.forEach(enemy => {
            if (!enemy.isDying && (enemy.behavior === 'chase' || (enemy.behavior === 'zigzag' && enemy.isAerial))) this._renderEnemyIfVisible(enemy);
        });

        // 6.6. クリア演出中のプレイヤー（喜びジャンプを前景に表示）
        if (this.owner.titleState === 'clear' && this.owner.player && !this.owner.player.isDead) {
            this.owner.player.render(this.owner.ctx, this.owner.TILE_SIZE, this.owner.camera);
        }

        // 7. 特殊プロジェクタイル (近接と回転は一番手前、FGブロックよりも前面)
        this.owner.projectiles.forEach(proj => {
            if (proj.shotType === 'melee' || proj.shotType === 'orbit') {
                this.renderProjectileOrItem(proj);
            }
        });

        // 8. 死亡中の敵（FGレイヤーより手前に表示）
        this.owner.enemies.forEach(enemy => {
            if (enemy.isDying) {
                enemy.render(this.owner.ctx, this.owner.TILE_SIZE, this.owner.camera);
            }
        });

        // 8.5. 死亡中のプレイヤー（FGレイヤーより手前に表示）
        if (this.owner.player && this.owner.player.isDead && this.owner.player.isDying) {
            this.owner.player.render(this.owner.ctx, this.owner.TILE_SIZE, this.owner.camera);
        }

        // 10. パーティクル
        this.renderParticles();

        // 10.5. とびら白点滅エフェクト
        this.renderDoorFlash();

        // 11. UI
        this.renderUI();

        // 12. 看板メッセージウィンドウ
        if (this.owner.signMessageActive) {
            this.renderSignMessageWindow();
        }

    }

    // ========== レイヤー描画 ==========
    renderLayer(layer, startX, startY, endX, endY, skipDestroyed = true) {
        if (!layer) return;
        const templates = App.projectData.templates || [];
        const stage = App.projectData.stage;
        const sprites = App.projectData.sprites;
        // 各タイルを独立計算するとfloat誤差でタイル間に隙間が生じるため基点からの整数加算で統一
        const screenXBase = Math.floor((startX - this.owner.camera.x) * this.owner.TILE_SIZE);
        const screenYBase = Math.floor((startY - this.owner.camera.y) * this.owner.TILE_SIZE);

        // 32x32スプライトは左上タイルが可視範囲の1つ外でも右下半分が画面内に残るため、開始を1広げる
        for (let y = startY - 1; y < endY; y++) {
            if (y < 0 || y >= stage.height) continue;
            for (let x = startX - 1; x < endX; x++) {
                if (x < 0 || x >= stage.width) continue;

                if (skipDestroyed && this.owner.destroyedTiles.has(`${x},${y}`)) continue;

                const tileId = layer[y][x];
                if (tileId >= 0) {
                    let spriteIdx = -1;
                    if (tileId >= 100) {
                        const template = templates[tileId - 100];
                        if (template && (template.type === 'item' || template.type === 'enemy' || template.type === 'player')) continue;
                        const { frames, speed } = this._resolveAnimSlot(template?.sprites || {});
                        spriteIdx = this._getAnimSpriteIdx(frames, speed, this.owner.tileAnimationFrame);
                    } else {
                        spriteIdx = tileId;
                    }

                    if (spriteIdx !== undefined && spriteIdx >= 0) {
                        const screenX = screenXBase + (x - startX) * this.owner.TILE_SIZE;
                        const screenY = screenYBase + (y - startY) * this.owner.TILE_SIZE;
                        this.renderSprite(sprites[spriteIdx], screenX, screenY, App.nesPalette);
                        const flashT = this.owner.damagingTiles.get(`${x},${y}`);
                        if (flashT > 0 && flashT % 2 === 0) {
                            const woc = this._getCachedWhiteSpriteCanvas(sprites[spriteIdx]);
                            const displaySize = sprites[spriteIdx].size === 2 ? this.owner.TILE_SIZE * 2 : this.owner.TILE_SIZE;
                            this.owner.ctx.drawImage(woc, screenX, screenY, displaySize, displaySize);
                        }
                    }
                }
            }
        }
    }

    // ========== フィルタリング付きレイヤー描画 ==========
    renderLayerFiltered(layer, startX, startY, endX, endY, collisionOnly, gimmickPositions) {
        if (!layer) return;
        const templates = App.projectData.templates || [];
        const stage = App.projectData.stage;
        const sprites = App.projectData.sprites;
        // 各タイルを独立計算するとfloat誤差でタイル間に隙間が生じるため基点からの整数加算で統一
        const screenXBase = Math.floor((startX - this.owner.camera.x) * this.owner.TILE_SIZE);
        const screenYBase = Math.floor((startY - this.owner.camera.y) * this.owner.TILE_SIZE);

        // 32x32スプライトは左上タイルが可視範囲の1つ外でも右下半分が画面内に残るため、開始を1広げる
        for (let y = startY - 1; y < endY; y++) {
            if (y < 0 || y >= stage.height) continue;
            for (let x = startX - 1; x < endX; x++) {
                if (x < 0 || x >= stage.width) continue;

                if (this.owner.destroyedTiles.has(`${x},${y}`)) continue;
                if (gimmickPositions.has(`${x},${y}`)) continue;

                const tileId = layer[y][x];
                if (tileId >= 0) {
                    let template = null;
                    let spriteIdx = -1;
                    let hasCollision = false;

                    if (tileId >= 100) {
                        template = templates[tileId - 100];
                        if (template && (template.type === 'item' || template.type === 'enemy' || template.type === 'player')) continue;

                        if (template && template.type === 'material') {
                            hasCollision = template.config?.collision !== false && template.config?.gimmick !== 'ladder' && template.config?.gimmick !== 'spawner';
                        }

                        const { frames, speed } = this._resolveAnimSlot(template?.sprites || {});
                        spriteIdx = this._getAnimSpriteIdx(frames, speed, this.owner.tileAnimationFrame);
                    } else {
                        spriteIdx = tileId;
                    }

                    if (collisionOnly !== hasCollision) continue;

                    if (spriteIdx !== undefined && spriteIdx >= 0) {
                        const screenX = screenXBase + (x - startX) * this.owner.TILE_SIZE;
                        const screenY = screenYBase + (y - startY) * this.owner.TILE_SIZE;
                        this.renderSprite(sprites[spriteIdx], screenX, screenY, App.nesPalette);
                        const flashT = this.owner.damagingTiles.get(`${x},${y}`);
                        if (flashT > 0 && flashT % 2 === 0) {
                            const woc = this._getCachedWhiteSpriteCanvas(sprites[spriteIdx]);
                            const displaySize = sprites[spriteIdx].size === 2 ? this.owner.TILE_SIZE * 2 : this.owner.TILE_SIZE;
                            this.owner.ctx.drawImage(woc, screenX, screenY, displaySize, displaySize);
                        }
                    }
                }
            }
        }
    }

    // ========== 敵描画ヘルパー ==========
    // frozen敵がFG衝突ブロック内にいる場合は非表示、それ以外は描画
    _renderEnemyIfVisible(enemy) {
        if (enemy.frozen) {
            const ex = Math.floor(enemy.x);
            const ey = Math.floor(enemy.y);
            if (this.owner.getCollision(ex, ey) === 1) return;
        }
        enemy.render(this.owner.ctx, this.owner.TILE_SIZE, this.owner.camera);
    }

    // ========== スプライト描画 ==========
    renderSprite(sprite, x, y, palette, flipX = false) {
        if (!sprite) return;
        const tileCount = sprite.size === 2 ? 2 : 1;
        const displaySize = this.owner.TILE_SIZE * tileCount;
        const oc = this._getCachedSpriteCanvas(sprite, palette);
        const ctx = this.owner.ctx;
        ctx.imageSmoothingEnabled = false;
        if (flipX) {
            ctx.save();
            ctx.translate(x + displaySize, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(oc, 0, y, displaySize, displaySize);
            ctx.restore();
        } else {
            ctx.drawImage(oc, x, y, displaySize, displaySize);
        }
    }

    // ========== メイン描画ラッパー ==========
    render() {
        this.renderGameScreen();
    }

    // ========== ローディング画面 ==========
    renderLoading() {
        const ctx = this.owner.ctx;
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, this.owner.canvas.width, this.owner.canvas.height);
        ctx.font = '16px "Press Start 2P", "BIZ UDPGothic", Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.fillText('Loading...', this.owner.canvas.width / 2, this.owner.canvas.height / 2);
    }

    // ========== タイトル・ワイプ演出 ==========
    renderTitleScreen() {
        const ctx = this.owner.ctx;
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, this.owner.canvas.width, this.owner.canvas.height);

        this.owner.titleBlinkTimer++;
        if (Math.floor(this.owner.titleBlinkTimer / 30) % 2 === 0) {
            const pushStartText = AppI18N.I18N['U449'][AppI18N.currentLang] || 'PUSH START';
            ctx.font = '13px "Press Start 2P", "BIZ UDPGothic", Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            ctx.fillStyle = '#ffffff';
            ctx.fillText(pushStartText, this.owner.canvas.width / 2, this.owner.canvas.height - 44);
        }

        if (this.owner.titleState === 'title') {
            document.getElementById('push-start-ui')?.classList.remove('hidden');
            this.owner.animationId = requestAnimationFrame(() => this.renderTitleScreen());
        }
    }

    renderWipe() {
        const ctx = this.owner.ctx;
        const progress = this.owner.wipeTimer / 30;

        if (this.owner.wipeTimer === 0) {
            document.getElementById('push-start-ui')?.classList.add('hidden');
        }

        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, this.owner.canvas.width, this.owner.canvas.height);

        const maxSize = Math.max(this.owner.canvas.width, this.owner.canvas.height);
        const size = maxSize * progress;
        const x = (this.owner.canvas.width - size) / 2;
        const y = (this.owner.canvas.height - size) / 2;

        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, size, size);
        ctx.clip();
        this.renderGameScreen();
        ctx.restore();
    }

    renderCloseWipe() {
        const ctx = this.owner.ctx;
        const progress = this.owner.gameOverTimer / 30;

        this.renderGameScreen();

        const maxSize = Math.max(this.owner.canvas.width, this.owner.canvas.height);
        const size = Math.floor(maxSize * (1 - progress));
        const x = Math.floor((this.owner.canvas.width - size) / 2);
        const y = Math.floor((this.owner.canvas.height - size) / 2);

        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, this.owner.canvas.width, y + 1);
        ctx.fillRect(0, y + size - 1, this.owner.canvas.width, this.owner.canvas.height - y - size + 2);
        ctx.fillRect(0, y, x + 1, size);
        ctx.fillRect(x + size - 1, y, this.owner.canvas.width - x - size + 2, size);
    }

    // ========== ゲームオーバー・クリア演出 ==========
    renderGameOverText() {
        const ctx = this.owner.ctx;
        const key = this.owner.timeUpTriggered ? 'U398T' : 'U398';
        const fallback = this.owner.timeUpTriggered ? 'TIME OVER' : 'GAME OVER';
        const gameOverText = (AppI18N.I18N[key] && AppI18N.I18N[key][AppI18N.currentLang]) || fallback;
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, this.owner.canvas.width, this.owner.canvas.height);
        ctx.font = '16px "Press Start 2P", "BIZ UDPGothic", Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        this._fillTextWithShadow(ctx, gameOverText, this.owner.canvas.width / 2, this.owner.canvas.height / 2);
    }

    renderGameOver() {
        // 互換性のため残す
        this.renderGameOverText();
    }

    renderClearEffect() {
        const ctx = this.owner.ctx;
        const w = this.owner.canvas.width;
        const h = this.owner.canvas.height;
        const stageClearText = AppI18N.I18N['U397'][AppI18N.currentLang] || 'STAGE CLEAR!';

        if (this.owner.clearTimer > 120) {
            const wipeProgress = Math.min((this.owner.clearTimer - 120) / 30, 1);
            const darkHeight = (h / 2) * wipeProgress;
            ctx.fillStyle = '#000000';
            ctx.fillRect(0, 0, w, darkHeight);
            ctx.fillRect(0, h - darkHeight, w, darkHeight);
        }

        if (Math.floor(this.owner.clearTimer / 10) % 2 === 0) {
            ctx.font = '16px "Press Start 2P", "BIZ UDPGothic", Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            this._fillTextWithShadow(ctx, stageClearText, w / 2, h / 2);
        }

        if (this.owner.clearTimer > 210) {
            this.owner.titleState = 'result';
            this.renderResultScreen();
        }
    }

    // ========== メッセージウィンドウ ==========
    renderSignMessageWindow() {
        const ctx = this.owner.ctx;
        const w = this.owner.canvas.width;
        const h = this.owner.canvas.height;
        const message = this.owner.signMessageText || '';

        // k8x12: 設計サイズ12pxのビットマップ風フォント。整数倍サイズ(24px=2x)で描画すればピクセル完全。
        // 加重幅で折返す（全角=2単位 / 半角=1単位、1行あたり20単位）。
        const fontPx = 24;
        const lineHeight = 32;
        const halfUnitPx = 12;
        const maxUnitsPerLine = 20;
        const padding = 20;

        const isHalfWidth = (ch) => {
            const cp = ch.codePointAt(0);
            return (cp >= 0x0020 && cp <= 0x007E) || (cp >= 0xFF61 && cp <= 0xFF9F);
        };

        // 行幅超過時、現在行に半角スペースがあれば最後のスペースで折返す（英文の単語境界対応）
        const measureUnits = (s) => {
            let n = 0;
            for (const c of s) n += isHalfWidth(c) ? 1 : 2;
            return n;
        };
        const lines = [];
        let current = '';
        let currentUnits = 0;
        for (const ch of message) {
            const u = isHalfWidth(ch) ? 1 : 2;
            if (currentUnits + u > maxUnitsPerLine) {
                const lastSpace = current.lastIndexOf(' ');
                if (lastSpace > 0) {
                    lines.push(current.slice(0, lastSpace));
                    current = current.slice(lastSpace + 1) + ch;
                    currentUnits = measureUnits(current);
                } else {
                    lines.push(current);
                    current = ch;
                    currentUnits = u;
                }
            } else {
                current += ch;
                currentUnits += u;
            }
        }
        if (current) lines.push(current);
        if (lines.length === 0) lines.push('');

        const textWidth = maxUnitsPerLine * halfUnitPx + padding * 2;
        const windowWidth = Math.max(textWidth, 180);
        const windowHeight = (lines.length * lineHeight) + padding * 2;
        const windowX = Math.round((w - windowWidth) / 2);
        const windowY = Math.round((h - windowHeight) / 2);

        // 白外枠：4辺の帯＋4隅を階段状チャンファーで描画（ファミコン風ドット感）
        // 1ドット=2px、枠幅=3ドット（6px）。四隅は 3x3 ドットの下三角のみ塗り。
        const dot = 2;
        const borderDots = 3;
        const borderPx = dot * borderDots;
        // 四隅の階段パターンを汎用描画。keepOuter=true → 外側対角を欠く（外枠用）、
        // false → 内側対角のみ塗る（内側黒上書き用）。
        const drawCornerTriangle = (cx, cy, flipX, flipY, keepOuter) => {
            for (let r = 0; r < borderDots; r++) {
                for (let c = 0; c < borderDots; c++) {
                    const keep = keepOuter
                        ? (c + r >= borderDots - 1)
                        : (c + r <  borderDots - 1);
                    if (!keep) continue;
                    const dx = flipX ? (borderDots - 1 - c) : c;
                    const dy = flipY ? (borderDots - 1 - r) : r;
                    ctx.fillRect(cx + dx * dot, cy + dy * dot, dot, dot);
                }
            }
        };
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(windowX, windowY - borderPx, windowWidth, borderPx);
        ctx.fillRect(windowX, windowY + windowHeight, windowWidth, borderPx);
        ctx.fillRect(windowX - borderPx, windowY, borderPx, windowHeight);
        ctx.fillRect(windowX + windowWidth, windowY, borderPx, windowHeight);
        drawCornerTriangle(windowX - borderPx, windowY - borderPx, false, false, true);
        drawCornerTriangle(windowX + windowWidth, windowY - borderPx, true, false, true);
        drawCornerTriangle(windowX - borderPx, windowY + windowHeight, false, true, true);
        drawCornerTriangle(windowX + windowWidth, windowY + windowHeight, true, true, true);
        ctx.fillStyle = '#000000';
        ctx.fillRect(windowX, windowY, windowWidth, windowHeight);
        ctx.fillStyle = '#FFFFFF';
        drawCornerTriangle(windowX, windowY, false, false, false);
        drawCornerTriangle(windowX + windowWidth - borderPx, windowY, true, false, false);
        drawCornerTriangle(windowX, windowY + windowHeight - borderPx, false, true, false);
        drawCornerTriangle(windowX + windowWidth - borderPx, windowY + windowHeight - borderPx, true, true, false);

        ctx.font = `${fontPx}px "k8x12", "BIZ UDPGothic", monospace`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';

        lines.forEach((line, idx) => {
            const measuredW = Math.round(ctx.measureText(line).width);
            const drawX = Math.round((w - measuredW) / 2);
            const drawY = windowY + padding + lineHeight * idx;
            ctx.fillText(line, drawX, drawY);
        });
    }

    // ========== プロジェクタイル・アイテム描画 ==========
    renderProjectileOrItem(obj) {
        let spriteIdx = obj.spriteIdx;
        if (obj.templateIdx !== undefined) {
            const template = App.projectData.templates[obj.templateIdx];
            if (template) {
                const preferredSlot = obj.animationSlot ||
                    (obj.itemType === 'transform' ? 'transformItem' : null);
                const { frames, speed } = this._resolveAnimSlot(template.sprites || {}, preferredSlot);
                if (obj.shotType === 'melee' && frames.length > 0) {
                    // 近接: 30F(duration) 内で1回再生し、最後のフレームを維持
                    const MELEE_DURATION = 30;
                    const interval = Math.max(1, Math.floor(MELEE_DURATION / frames.length));
                    const idx = frames[Math.min(Math.floor((obj.age || 0) / interval), frames.length - 1)];
                    if (idx !== undefined) spriteIdx = idx;
                } else {
                    const animIdx = this._getAnimSpriteIdx(frames, speed, this.owner.tileAnimationFrame);
                    if (animIdx >= 0) spriteIdx = animIdx;
                }
            }
        }

        const sprite = App.projectData.sprites[spriteIdx];
        if (!sprite) return;

        const screenX = Math.floor((obj.x - this.owner.camera.x) * this.owner.TILE_SIZE);
        const screenY = Math.floor((obj.y - this.owner.camera.y) * this.owner.TILE_SIZE);
        const flipX = obj.facingRight === false;
        this.renderSprite(sprite, screenX, screenY, App.nesPalette, flipX);
    }

    // ========== ドア点滅エフェクト ==========
    renderDoorFlash() {
        if (!this.owner.doorFlashTiles || this.owner.doorFlashTiles.length === 0) return;

        const ctx = this.owner.ctx;
        const tileSize = this.owner.TILE_SIZE;
        const camX = this.owner.camera.x;
        const camY = this.owner.camera.y;

        this.owner.doorFlashTiles = this.owner.doorFlashTiles.filter(flash => {
            if (flash.phase === 'wait') {
                flash.waitTimer--;
                if (flash.waitTimer <= 0) flash.phase = 'flash';

                if (flash.spriteData) {
                    const screenX = Math.floor((flash.x - camX) * tileSize);
                    const screenY = Math.floor((flash.y - camY) * tileSize);
                    this.renderSprite(flash.spriteData, screenX, screenY, App.nesPalette);
                }
                return true;
            }

            flash.flashTimer--;
            const alpha = flash.flashTimer / 20;

            if (flash.flashTimer <= 0) {
                if (flash.tileKey) {
                    if (!this.owner.destroyedTiles) this.owner.destroyedTiles = new Set();
                    this.owner.destroyedTiles.add(flash.tileKey);
                }
                return false;
            }

            const screenX = Math.floor((flash.x - camX) * tileSize);
            const screenY = Math.floor((flash.y - camY) * tileSize);

            if (flash.spriteData) {
                const sprite = flash.spriteData;
                const spriteSize = sprite.size || 1;
                const dimension = spriteSize === 2 ? 32 : 16;
                const pixelSize = tileSize / 16;

                ctx.globalAlpha = alpha;
                ctx.fillStyle = '#FFFFFF';
                for (let y = 0; y < dimension; y++) {
                    for (let x = 0; x < dimension; x++) {
                        if ((sprite.data[y]?.[x] ?? -1) >= 0) {
                            ctx.fillRect(screenX + x * pixelSize, screenY + y * pixelSize, pixelSize, pixelSize);
                        }
                    }
                }
                ctx.globalAlpha = 1.0;
            } else {
                ctx.globalAlpha = alpha;
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(screenX, screenY, tileSize, tileSize);
                ctx.globalAlpha = 1.0;
            }

            return true;
        });

        if (this.owner.doorAnimating && this.owner.doorFlashTiles.length === 0) {
            this.owner.doorAnimating = false;
        }
    }

    // ========== パーティクル ==========
    updateParticles() {
        this.owner.particles.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.015;
            p.life--;
        });
        this.owner.particles = this.owner.particles.filter(p => p.life > 0);
    }

    renderParticles() {
        const ctx = this.owner.ctx;
        const camX = this.owner.camera.x;
        const camY = this.owner.camera.y;
        const tileSize = this.owner.TILE_SIZE;
        const pixelScale = tileSize / 16;

        this.owner.particles.forEach(p => {
            ctx.fillStyle = p.color;
            ctx.fillRect(
                Math.floor((p.x - camX) * tileSize),
                Math.floor((p.y - camY) * tileSize),
                p.size * pixelScale,
                p.size * pixelScale
            );
        });
    }

    // ========== UI描画 ==========
    renderUI() {
        const ctx = this.owner.ctx;

        // ライフ表示
        if (this.owner.player && !this.owner.player.isDead) {
            const lifeSprites = this.owner.player.template?.sprites?.life;
            const frames = lifeSprites?.frames || [];
            const speed = lifeSprites?.speed ?? 4;
            const spriteIdx = this._getAnimSpriteIdx(frames, speed, this.owner.tileAnimationFrame);
            const sprite = spriteIdx >= 0 ? App.projectData.sprites[spriteIdx] : null;
            if (sprite) {
                const heartSize = 32;
                const pixelSize = heartSize / 16;
                for (let i = 0; i < this.owner.player.lives; i++) {
                    const posX = 10 + i * heartSize;
                    SpriteUtils.drawPixels(ctx, sprite, posX, 10, pixelSize, App.nesPalette);
                }
            }
        }

        // PAUSE / RE:START
        if (this.owner.isPaused && !this.owner.restartBlink) {
            const pauseText = AppI18N.I18N['U450'][AppI18N.currentLang] || 'PAUSE';
            ctx.font = '16px "Press Start 2P", "BIZ UDPGothic", Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            this._fillTextWithShadow(ctx, pauseText, this.owner.canvas.width / 2, this.owner.canvas.height / 2);
        }

        if (this.owner.restartBlink) {
            const centerX = this.owner.canvas.width / 2;
            const centerY = this.owner.canvas.height / 2;
            ctx.font = '16px "Press Start 2P", "BIZ UDPGothic", Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            this._fillTextWithShadow(ctx, 'RE:START', centerX, centerY);

            if (this.owner.restartProgress > 0) {
                const barWidth = 80;
                const barX = centerX - barWidth / 2;
                const barY = centerY + 14;
                ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
                ctx.fillRect(barX, barY, barWidth, 4);
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(barX, barY, barWidth * this.owner.restartProgress, 4);
            }
        }

        // タイマー表示（右上）
        if (this.owner.hasTimeLimit && this.owner.titleState === 'playing') {
            const min = Math.floor(this.owner.remainingTime / 60);
            const sec = this.owner.remainingTime % 60;
            const timeText = `${min}:${sec.toString().padStart(2, '0')}`;
            const isLow = this.owner.remainingTime <= 10;
            const color = isLow ? '#ff4444' : '#ffffff';

            ctx.font = '16px "Press Start 2P", "BIZ UDPGothic", Arial';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'top';
            this._fillTextWithShadow(ctx, timeText, this.owner.canvas.width - 10, 10, color);
        }

        // スコア表示（中央上）
        if (App.projectData.stage.showScore) {
            const scoreText = this.owner.score.toString().padStart(6, '0');
            ctx.font = '16px "Press Start 2P", "BIZ UDPGothic", Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            this._fillTextWithShadow(ctx, scoreText, this.owner.canvas.width / 2, 10);
        }
    }

    // ========== リザルト画面 ==========
    renderResultScreen() {
        const app = (typeof window !== 'undefined' && window.App) || (typeof App !== 'undefined' && App);
        const isCreatorMode = app && !app.isPlayOnlyMode;

        if (isCreatorMode) {
            const overlay = document.getElementById('result-overlay');
            if (overlay) overlay.classList.add('hidden');
            this.owner.stop();
            this.owner.hasStarted = false;
            this.owner.titleState = 'title';
            this.owner.clearTimer = 0;
            this.owner.gameOverTimer = 0;
            this.owner.gameOverPending = false;
            app.switchScreen('play');
            if (typeof GameEngine !== 'undefined') GameEngine.showPreview();
            document.querySelectorAll('#toolbar-nav .toolbar-icon').forEach(b => b.classList.remove('active-nav'));
            const navPlayBtn = document.getElementById('nav-play-btn');
            if (navPlayBtn) navPlayBtn.classList.add('active-nav');
            return;
        }

        const overlay = document.getElementById('result-overlay');
        if (!overlay) return;

        const scoreContainer = document.getElementById('result-score-container');
        const scoreVal = document.getElementById('result-score-value');
        const highVal = document.getElementById('result-highscore-value');
        const highName = document.getElementById('result-highscore-name');
        const highRow = highVal ? highVal.closest('.result-score-row') : null;
        const shareBtn = document.getElementById('result-share-btn');
        const title = document.getElementById('result-title');

        if (this.owner.isCleared) {
            title.textContent = 'STAGE CLEAR!';
            title.style.color = '';
            title.classList.add('rainbow');
        } else {
            title.textContent = 'GAME OVER';
            title.classList.remove('rainbow');
            title.style.color = '#ff4444';
        }

        const showScore = App.projectData.stage.showScore !== false;
        const gameId = App._sharedGameId || App.projectData?.meta?.shareId;
        if (showScore && scoreContainer) {
            scoreContainer.classList.remove('hidden');
            if (scoreVal) scoreVal.textContent = this.owner.score.toString().padStart(6, '0');
            // グローバルハイスコアは公開ゲーム（shareIdあり）のみ表示
            if (highRow) {
                if (gameId) {
                    highRow.classList.remove('hidden');
                    if (highVal) highVal.textContent = this.owner.highScore.toString().padStart(6, '0');
                    if (highName) highName.textContent = this.owner.highScoreName ? ' ' + this.owner.highScoreName : '';
                } else {
                    highRow.classList.add('hidden');
                }
            }
            if (shareBtn) shareBtn.classList.remove('hidden');
        } else {
            if (scoreContainer) scoreContainer.classList.add('hidden');
            if (shareBtn) shareBtn.classList.add('hidden');
        }

        // 新記録 → ネーム入力モーダル → Firebase 送信
        if (showScore && gameId && this.owner.newHighScore && !this.owner._highScoreSubmitted) {
            this.owner._highScoreSubmitted = true;
            this._promptHighScoreName(gameId, this.owner.score, highVal, highName);
        }

        const likeArea = document.getElementById('result-like-area');

        if (likeArea) {
            if (gameId) {
                likeArea.classList.remove('hidden');
                const likeBtn = document.getElementById('result-like-btn');
                if (likeBtn) {
                    likeBtn.classList.toggle('liked', !!App._hasLikedThisSession);
                    likeBtn.disabled = !!App._hasLikedThisSession;
                }
                const countEl = document.getElementById('result-like-count');
                if (countEl) countEl.textContent = App._likesCount || 0;
            } else {
                likeArea.classList.add('hidden');
            }
        }

        const remixWrapper = document.getElementById('result-remix-wrapper');
        if (remixWrapper) {
            remixWrapper.classList.toggle('hidden', !(App.isPlayOnlyMode && App.projectData?.meta?.remixOK));
        }

        this._updateResultGameInfo(app);
        overlay.classList.remove('hidden');
    }

    _promptHighScoreName(gameId, score, highVal, highName) {
        const modal = document.getElementById('highscore-name-modal');
        const input = document.getElementById('highscore-name-input');
        const okBtn = document.getElementById('highscore-name-ok');
        const skipBtn = document.getElementById('highscore-name-skip');
        const scoreEl = document.getElementById('highscore-name-score');
        const noBadge = document.getElementById('highscore-no-badge');
        if (!modal || !input || !okBtn || !skipBtn) return;

        const slotsEl = document.getElementById('highscore-slots');
        const focusInput = () => {
            try { input.focus({ preventScroll: true }); } catch (_) { input.focus(); }
        };
        const syncSlots = () => {
            if (!slotsEl) return;
            const v = (input.value || '').toUpperCase();
            slotsEl.querySelectorAll('.slot').forEach((s, i) => {
                s.textContent = v[i] || '_';
                s.classList.toggle('blink', i === v.length && i < 3);
            });
        };

        if (scoreEl) scoreEl.textContent = score.toString().padStart(6, '0');
        // 前回スキップ時に保存された '---' はプレースホルダ扱いとして空に戻す
        const recalled = ShareHighScore.recallName() || '';
        input.value = (recalled === '---') ? '' : recalled;
        if (noBadge) noBadge.classList.add('hidden');
        if (slotsEl) slotsEl.classList.remove('shake');
        modal.classList.remove('hidden');
        syncSlots();
        input.oninput = syncSlots;
        // 可能な限り最初からキーボードを開く(非iOS系は確実に効く)
        setTimeout(focusInput, 50);
        // iOS では自動フォーカスが効かないため、モーダル初回タップで必ずフォーカスを当てる
        const openKeyboard = (e) => {
            if (e.target.closest('#highscore-name-ok, #highscore-name-skip')) return;
            focusInput();
        };
        modal.addEventListener('pointerdown', openKeyboard);

        const rejectBlocked = () => {
            // ブザー音
            if (typeof NesAudio !== 'undefined' && NesAudio.playUnifiedSE) {
                NesAudio.playUnifiedSE({
                    waveType: 'square',
                    envelopeMode: 'legacy4step',
                    frequencyStart: 180,
                    frequencySlide: -40,
                    sustainTime: 0.08,
                    decayTime: 0.15,
                    masterVolume: 0.35,
                    repeatCount: 2
                });
            }
            // NO! バッジを再表示（アニメーション再始動のため一度消す）
            if (noBadge) {
                noBadge.classList.add('hidden');
                void noBadge.offsetWidth;
                noBadge.classList.remove('hidden');
            }
            // スロットシェイク
            if (slotsEl) {
                slotsEl.classList.remove('shake');
                void slotsEl.offsetWidth;
                slotsEl.classList.add('shake');
            }
            input.select();
        };

        const submit = async (name) => {
            modal.classList.add('hidden');
            okBtn.onclick = null;
            skipBtn.onclick = null;
            input.onkeydown = null;
            input.oninput = null;
            modal.removeEventListener('pointerdown', openKeyboard);
            const ok = await ShareHighScore.submit(gameId, score, name);
            // '---' はスキップ用プレースホルダなので記憶しない
            if (ok && name !== '---') ShareHighScore.rememberName(name);
            // 送信可否にかかわらず最新キャッシュを UI に反映（他ユーザーに抜かれていた場合も対応）
            const cached = ShareHighScore.getCached(gameId);
            if (cached) {
                if (highVal) highVal.textContent = cached.score.toString().padStart(6, '0');
                if (highName) highName.textContent = cached.name ? ' ' + cached.name : '';
            }
        };

        okBtn.onclick = () => {
            const val = input.value || '';
            // iOS 等でキーボード未起動のまま OK をタップした場合、スキップ扱いを避けて
            // まずフォーカスだけ当てる(= 入力モードへ移行)
            if (!val && document.activeElement !== input) {
                focusInput();
                return;
            }
            if (ShareHighScore.isBlocked(val)) {
                rejectBlocked();
                return;
            }
            submit(val || '---');
        };
        skipBtn.onclick = () => submit('---');
        input.onkeydown = (e) => {
            if (e.key === 'Enter') { e.preventDefault(); okBtn.click(); }
        };
    }

    _updateResultGameInfo(app) {
        const pd = app?.projectData;
        const titleEl = document.getElementById('result-game-title');
        const authorEl = document.getElementById('result-game-author');
        const remixEl = document.getElementById('result-remix-info');
        const origTitleEl = document.getElementById('result-original-title');
        const origAuthorEl = document.getElementById('result-original-author');
        const origLinkWrap = document.getElementById('result-remix-link-wrap');

        if (titleEl) titleEl.textContent = pd?.meta?.name || '';
        if (authorEl) authorEl.textContent = pd?.meta?.author || '';

        // Remixデータがある場合のみ行全体を表示
        const hasRemix = !!(pd?.meta?.originalAuthor);
        if (remixEl) {
            if (hasRemix) {
                if (origTitleEl) origTitleEl.textContent = pd.meta.originalTitle || 'Unknown';
                if (origAuthorEl) origAuthorEl.textContent = pd.meta.originalAuthor;
                remixEl.classList.remove('hidden');
                const origShareId = pd.meta.originalShareId;
                if (origLinkWrap) {
                    origLinkWrap.onclick = origShareId
                        ? async () => {
                            const available = await Share.isGameAvailable(origShareId);
                            if (available === true) {
                                window.open(Share.createShortUrl(origShareId), '_blank');
                            } else if (available === false) {
                                App.showToast(AppI18N.t('U557'));
                            } else {
                                App.showToast(AppI18N.t('U558'));
                            }
                        }
                        : null;
                }
            } else {
                remixEl.classList.add('hidden');
                if (origLinkWrap) origLinkWrap.onclick = null;
            }
        }
    }
}
