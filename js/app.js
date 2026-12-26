/**
 * PixelGameKit - メインアプリケーション
 */

// グローバル状態
const App = {
    currentScreen: 'play',
    projectData: null,
    isPlayOnlyMode: false, // 共有URL読み込み時はtrue（編集不可）

    // パレットプリセット
    PALETTE_PRESETS: {
        famitory: {
            name: 'ファミトリー',
            colors: [
                '#ffffff', '#bcbcbc', '#757575', '#000000',
                '#abe7ff', '#3CBCFC', '#0073ef', '#271b8f',
                '#d7cbff', '#a78Bfd', '#8300f3', '#47009f',
                '#FDADCA', '#FF77B7', '#EF217E', '#AB0058',
                '#FDC4AB', '#FD972B', '#E71B08', '#910E02',
                '#FFE7A3', '#FDD745', '#BA7400', '#7F4100',
                '#abf3bf', '#4fdf4B', '#00ab00', '#005100'
            ]
        },
        pastel: {
            name: 'パステル',
            colors: [
                '#FFB6C1', '#FFC0CB', '#FFD1DC', '#FFDAB9', '#FFE4B5', '#FFFACD', '#E0FFE0', '#98FB98',
                '#AFEEEE', '#B0E0E6', '#ADD8E6', '#E6E6FA', '#DDA0DD', '#D8BFD8', '#FFFFFF', '#000000'
            ]
        },
        famicom: {
            name: 'ファミコン',
            colors: [
                '#7C7C7C', '#0000FC', '#0000BC', '#4428BC', '#940084', '#A80020', '#A81000', '#881400',
                '#503000', '#007800', '#006800', '#005800', '#004058', '#000000', '#000000', '#000000',
                '#BCBCBC', '#0078F8', '#0058F8', '#6844FC', '#D800CC', '#E40058', '#F83800', '#E45C10',
                '#AC7C00', '#00B800', '#00A800', '#00A844', '#008888', '#000000', '#000000', '#000000',
                '#F8F8F8', '#3CBCFC', '#6888FC', '#9878F8', '#F878F8', '#F85898', '#F87858', '#FCA044',
                '#F8B800', '#B8F818', '#58D854', '#58F898', '#00E8D8', '#787878', '#000000', '#000000',
                '#FCFCFC', '#A4E4FC', '#B8B8F8', '#D8B8F8', '#F8B8F8', '#F8A4C0', '#F0D0B0', '#FCE0A8',
                '#F8D878', '#D8F878', '#B8F8B8', '#B8F8D8', '#00FCFC', '#D8D8D8'
            ]
        },
        gameboy: {
            name: 'ゲームボーイ',
            colors: ['#282818', '#686850', '#A0A088', '#C8C8A8']
        },
        mono: {
            name: 'モノクロ',
            colors: ['#000000', '#333333', '#555555', '#777777', '#999999', '#BBBBBB', '#DDDDDD', '#FFFFFF']
        }
    },

    // デフォルトパレット（パステル）
    nesPalette: null, // initで設定

    // 初期化
    init() {
        console.log('FAMITORY initializing...');

        // PC環境判定（マウスホバー＆精密ポインタ）: キーラベル表示などの切替に使う
        try {
            if (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
                document.body.classList.add('pc-env');
            }
        } catch (_) {}

        // デフォルトパレットをファミトリーに設定
        if (!this.nesPalette) {
            this.nesPalette = this.PALETTE_PRESETS.famitory.colors.slice();
        }

        this.registerServiceWorker();
        this.checkForUpdate();

        // メッセージアイテム用ピクセルフォントを先読み（Canvas描画のちらつき防止）
        if (document.fonts && document.fonts.load) {
            document.fonts.load('24px "k8x12"').catch(() => {});
        }

        // 共有URL(?g= or #hash)か同期判定 — クリエイターUI/エディットキーの一瞬表示を防ぐ
        const urlParams = new URLSearchParams(window.location.search);
        const hasSharedGame = !!urlParams.get('g') || !!window.location.hash.slice(1);
        if (hasSharedGame) {
            this.isPlayOnlyMode = true;
            // ローカルの自プロジェクトを読み込まず、空プレースホルダで描画
            AppProject.loadPlaceholderProject();
        } else {
            AppProject.loadOrCreateProject();
        }
        this.initMenu();
        if (hasSharedGame) this.applyPlayOnlyMode();
        AppProject.checkUrlData();
        AppProject.initAutosave();

        // 各エディタ初期化
        if (typeof SpriteEditor !== 'undefined') SpriteEditor.init();
        if (typeof StageEditor !== 'undefined') StageEditor.init();
        if (typeof SoundEditor !== 'undefined') SoundEditor.init();
        if (typeof GameEngine !== 'undefined') {
            GameEngine.init();
            GameEngine.initResultEvents(); // リザルト画面イベント初期化
        }
        if (typeof GameController !== 'undefined') GameController.init();

        // 初期画面表示
        this.switchScreen('play');

        // iOSドラッグスクロール防止（必要な場所以外）
        this.preventIOSScroll();

        // ビューポートスケーリング（クロスデバイス対応）
        this.adjustViewportScale();
        window.addEventListener('resize', () => this.adjustViewportScale());
        window.addEventListener('orientationchange', () => {
            setTimeout(() => this.adjustViewportScale(), 100);
        });

        // レイアウト確定後にリサイズ再実行（初回読み込み時のタイミングずれ対策）
        setTimeout(() => this.refreshCurrentScreen(), 100);

        // PC向け：マウスドラッグ・ホイールでのスクロールを有効化
        this.enableDragScroll();
        this.initWheelScrolls();

        // iOS/Safari向けのグローバルなAudioContext復帰処理（ユーザーインタラクション時に発火）
        const resumeAudioContexts = () => {
            // SE用 AudioContext（NesAudio）
            if (typeof NesAudio !== 'undefined') {
                NesAudio.ensureContext();
            }
            // ゲームBGM用
            if (typeof GameEngine !== 'undefined' && GameEngine.gameBgmPlayer?.audioCtx?.state === 'suspended') {
                GameEngine.gameBgmPlayer.audioCtx.resume().catch(() => {});
            }
            // BGMエディタ用
            if (typeof SoundEditor !== 'undefined' && SoundEditor.player?.audioCtx?.state === 'suspended') {
                SoundEditor.player.audioCtx.resume().catch(() => {});
            }
        };
        document.addEventListener('touchstart', resumeAudioContexts, { passive: true });
        document.addEventListener('mousedown', resumeAudioContexts);

        console.log('FAMITORY initialized!');
    },

    // ビューポートスケーリング（クロスデバイス対応）
    // 基準UIサイズを保ったまま、画面サイズに合わせて全体を拡大縮小する
    adjustViewportScale() {
        const app = document.getElementById('app');
        if (!app) return;

        const screenWidth = window.innerWidth;
        const screenHeight = window.innerHeight;

        // スマホ横向き + PLAY画面のみ横向きレイアウトを適用（PC除外: 高さ600px以上）
        const isLandscape = screenWidth > screenHeight;
        const isMobileHeight = screenHeight < 600;
        if (isLandscape && isMobileHeight && this.currentScreen === 'play') {
            app.classList.add('landscape-play');
            app.style.width = screenWidth + 'px';
            app.style.height = screenHeight + 'px';
            app.style.maxWidth = 'none';
            app.style.transform = 'none';
            app.style.transformOrigin = '';
            app.style.marginTop = '0';
            document.body.style.overflow = 'hidden';
            document.body.style.display = 'flex';
            document.body.style.justifyContent = 'center';
            document.body.style.alignItems = 'center';
            document.body.style.backgroundColor = document.body.classList.contains('dark-mode') ? '#000000' : '#ffffff';
            document.body.style.height = '100dvh';
            document.body.style.margin = '0';
            // レイアウト確定後にキャンバスサイズを再計算
            requestAnimationFrame(() => {
                if (typeof GameEngine !== 'undefined') GameEngine.resize();
            });
            console.log(`Landscape play: ${screenWidth}x${screenHeight}`);
            return;
        }

        app.classList.remove('landscape-play');

        // 基準サイズ: iPhone 8/SE2 想定の幅と高さ
        const baseWidth = 375;
        const baseHeight = 667;

        // 幅か高さ、画面に収めるためにより小さい方の比率を選択
        const scaleX = screenWidth / baseWidth;
        const scaleY = screenHeight / baseHeight;
        const scale = Math.min(scaleX, scaleY);

        // PC等で大きくなりすぎないよう上限を設定
        const cappedScale = Math.min(scale, 2.5);
        this.viewportScale = cappedScale;

        // アプリコンテナの物理サイズを固定
        app.style.width = baseWidth + 'px';
        app.style.height = baseHeight + 'px';
        app.style.maxWidth = 'none';

        // CSS transformでスケーリング
        app.style.transform = `scale(${cappedScale})`;
        app.style.transformOrigin = 'center center';

        // bodyをセンタリング用に設定
        document.body.style.overflow = 'hidden';
        document.body.style.display = 'flex';
        document.body.style.justifyContent = 'center';
        document.body.style.alignItems = 'center';
        document.body.style.backgroundColor = document.body.classList.contains('dark-mode') ? '#000000' : '#ffffff';
        document.body.style.height = '100dvh';
        document.body.style.margin = '0';

        // マージンや位置の個別調整はFlexboxに任せるためクリア
        app.style.marginTop = '0';

        // レイアウト確定後にキャンバスサイズも再計算（横→縦戻し時のDOMオーバーレイ連動用）
        requestAnimationFrame(() => {
            if (typeof GameEngine !== 'undefined') GameEngine.resize();
        });

        console.log(`Viewport scaled to ${cappedScale.toFixed(2)} for ${screenWidth}x${screenHeight}`);
    },

    // iOSでのドラッグによる全画面スクロールを防止
    preventIOSScroll() {
        // 全てのtouchmoveをデフォルトで防止し、必要な要素のみ許可（ホワイトリスト方式）
        document.addEventListener('touchmove', (e) => {
            let target = e.target;

            // 許可する要素をチェック
            while (target && target !== document.body) {
                // 許可するタグ
                if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
                    return;
                }

                // 許可するクラス（ドラッグ操作が必要な要素）
                if (target.classList.contains('allow-scroll') ||
                    target.classList.contains('sb-box') ||
                    target.classList.contains('hue-slider') ||
                    target.classList.contains('game-dpad') ||
                    target.classList.contains('dpad-area')) {
                    return;
                }

                // overflow-y: auto/scroll かつコンテンツが実際に溢れている要素は許可
                const cs = window.getComputedStyle(target);
                if ((cs.overflowY === 'auto' || cs.overflowY === 'scroll') &&
                    target.scrollHeight > target.clientHeight) {
                    return;
                }

                // 許可するID（特定の要素）
                const allowedIds = [
                    'sprite-canvas',
                    'stage-canvas',
                    'bgm-canvas',
                    'sprite-list',
                    'tile-list',
                    'paint-canvas', // 追加
                    'tile-config-panel',
                    'stage-settings-content',
                    'paint-tools',
                    'color-scroll-container',
                    'stage-tools'
                ];
                if (target.id && allowedIds.includes(target.id)) {
                    // スクロール可能な要素のみ許可
                    const style = window.getComputedStyle(target);
                    if (style.overflowY === 'auto' || style.overflowY === 'scroll' ||
                        style.overflowX === 'auto' || style.overflowX === 'scroll') {
                        return;
                    }
                    // canvasは許可
                    if (target.tagName === 'CANVAS') {
                        return;
                    }
                }

                // canvas要素は許可
                if (target.tagName === 'CANVAS') {
                    return;
                }

                target = target.parentElement;
            }

            // それ以外は全てスクロール防止
            e.preventDefault();
        }, { passive: false });
    },

    // PC向け：マウスドラッグでのスクロール（.gallery-scroll）
    enableDragScroll() {
        const sliders = document.querySelectorAll('.gallery-scroll');
        sliders.forEach(slider => {
            let isDown = false;
            let startX;
            let scrollLeft;
            let isDragging = false; // ドラッグ中かどうか（クリック誤爆防止用）

            // 初期カーソル
            slider.style.cursor = 'grab';

            slider.addEventListener('mousedown', (e) => {
                isDown = true;
                isDragging = false;
                startX = e.pageX - slider.offsetLeft;
                scrollLeft = slider.scrollLeft;
                slider.style.cursor = 'grabbing';
            });

            slider.addEventListener('mouseleave', () => {
                isDown = false;
                slider.style.cursor = 'grab';
            });

            slider.addEventListener('mouseup', () => {
                isDown = false;
                slider.style.cursor = 'grab';
                // ドラッグしていた場合はフラグを少し遅延させて下ろす（clickイベントで判定するため）
                if (isDragging) {
                    setTimeout(() => { isDragging = false; }, 100);
                }
            });

            slider.addEventListener('mousemove', (e) => {
                if (!isDown) return;
                e.preventDefault();
                const x = e.pageX - slider.offsetLeft;
                const scale = this.viewportScale || 1;
                const walk = (x - startX) / scale; // スケールを考慮して1:1に補正

                // 5px以上動いたらドラッグとみなす
                if (Math.abs(x - startX) > 5) {
                    isDragging = true;
                }

                slider.scrollLeft = scrollLeft - walk;
            });

            // ドラッグ中のクリックイベントを無効化（キャプチャフェーズで止める）
            slider.addEventListener('click', (e) => {
                if (isDragging) {
                    e.preventDefault();
                    e.stopPropagation();
                }
            }, true);
        });
    },

    // PC向け：ホイールスクロール（横スクロールエリア共通）
    initWheelScrolls() {
        const ids = ['sprite-scroll-container', 'color-scroll-container', 'tile-scroll-container', 'keyboard-area'];
        ids.forEach(id => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('wheel', (e) => {
                if (e.deltaY === 0) return;
                e.preventDefault();
                el.scrollLeft += e.deltaY;
            }, { passive: false });
        });
    },

    registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
                .then(reg => console.log('SW registered'))
                .catch(err => console.warn('SW registration failed:', err));
        }
    },

    // version.json を参照し、前回保存バージョンと差があればキャッシュを破棄して自動リロード。
    // localStorage の pgk_* (ゲームデータ) は触らない。
    async checkForUpdate() {
        try {
            const res = await fetch('./version.json', { cache: 'no-store' });
            if (!res.ok) return;
            const data = await res.json();
            const latest = data && data.version;
            if (!latest) return;
            const key = 'famitory_app_version';
            const prev = localStorage.getItem(key);
            if (prev === latest) return;
            localStorage.setItem(key, latest);
            if (prev === null) return; // 初回訪問はリロード不要
            console.log('[update] ' + prev + ' -> ' + latest + ', clearing caches...');
            try {
                if (window.caches && caches.keys) {
                    const names = await caches.keys();
                    await Promise.all(names.map(n => caches.delete(n)));
                }
            } catch (_) {}
            try {
                if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
                    const regs = await navigator.serviceWorker.getRegistrations();
                    await Promise.all(regs.map(r => r.unregister()));
                }
            } catch (_) {}
            location.reload();
        } catch (_) {}
    },

    // プレイ専用モードのUI適用（ヘッダーはクリエイターと同じ配置、許可外はグレーアウト）
    applyPlayOnlyMode() {
        // ファイルツールバー: NEW / OPEN は有効（自分の保存データにアクセス可）、SAVE / SHARE はグレーアウト
        const lockedFileIds = ['save-icon-btn', 'share-icon-btn'];
        lockedFileIds.forEach(id => {
            const btn = document.getElementById(id);
            if (btn) btn.classList.add('locked');
        });

        // ナビゲーション: PLAY のみ有効、PIXEL / STAGE / SONG はグレーアウト
        const lockedNavIds = ['nav-paint-btn', 'nav-stage-btn', 'nav-sound-btn'];
        lockedNavIds.forEach(id => {
            const btn = document.getElementById(id);
            if (btn) btn.classList.add('locked');
        });
    },

    // グレーアウト解除（クリエイターモードへ移行）
    unlockCreatorMode() {
        this.isPlayOnlyMode = false;
        if (!this.currentProjectName) {
            this.currentProjectName = this.projectData?.meta?.name || 'MyGame';
        }
        // 全ボタンの locked を解除
        document.querySelectorAll('.toolbar-icon.locked').forEach(btn => {
            btn.classList.remove('locked');
        });

        // 共有URL(?g= / #hash)が残っているとリロードで共有ゲーム(player-only)に戻るためクリア
        if (window.location.search || window.location.hash) {
            history.replaceState(null, '', window.location.pathname);
        }

        this.showToast(AppI18N.I18N['U354']?.[AppI18N.currentLang] || '編集モードに切り替わりました');
        // 現在の画面をリフレッシュ
        this.refreshCurrentScreen();
    },

    // エディットキー入力モーダルを表示
    showEditKeyModal() {
        const modal = document.getElementById('editkey-modal');
        const input = document.getElementById('editkey-input');
        const error = document.getElementById('editkey-error');
        if (!modal || !input) return;

        input.value = '';
        if (error) error.classList.add('hidden');
        modal.classList.remove('hidden');
        setTimeout(() => input.focus(), 100);
    },

    // エディットキー認証イベント初期化
    initEditKeyModal() {
        const modal = document.getElementById('editkey-modal');
        const input = document.getElementById('editkey-input');
        const okBtn = document.getElementById('editkey-ok');
        const cancelBtn = document.getElementById('editkey-cancel');
        const pasteBtn = document.getElementById('editkey-paste');
        const error = document.getElementById('editkey-error');
        if (!modal) return;

        pasteBtn?.addEventListener('click', async () => {
            if (!input) return;
            // 先に入力欄へフォーカス（iOS で許諾UIが入力欄側に出るように）
            input.focus();
            try {
                const text = await navigator.clipboard.readText();
                input.value = (text || '').trim().slice(0, 8);
                error?.classList.add('hidden');
            } catch (_) {
                // 許諾拒否・非対応時は何もしない
            }
            // 貼付有無に関わらずキーボードを閉じる
            input.blur();
        });

        const verify = () => {
            const inputKey = input?.value?.trim();
            const correctKey = this.projectData?.meta?.editKey;

            // editKeyが未設定（旧データ）の場合はそのまま解除
            if (!correctKey) {
                modal.classList.add('hidden');
                this.unlockCreatorMode();
                return;
            }

            if (inputKey === correctKey) {
                modal.classList.add('hidden');
                this.unlockCreatorMode();
            } else {
                if (error) error.classList.remove('hidden');
            }
        };

        okBtn?.addEventListener('click', verify);
        cancelBtn?.addEventListener('click', () => modal.classList.add('hidden'));
        // Enter キーでも認証
        input?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') verify();
        });
        // 入力し直したらエラーメッセージを伏せる
        input?.addEventListener('input', () => {
            if (error) error.classList.add('hidden');
        });
        // 背景クリックで閉じる
        modal?.addEventListener('click', (e) => {
            if (e.target === modal) modal.classList.add('hidden');
        });
    },

    initMenu() {
        // 現在のプロジェクト名
        this.currentProjectName = null;

        // 新規プロジェクト（NEW）
        document.getElementById('new-icon-btn')?.addEventListener('click', () => {
            AppProject.showNewGameModal();
        });

        // 開く（OPEN） -> プロジェクトリスト
        document.getElementById('load-icon-btn')?.addEventListener('click', () => {
            AppProject.showSimpleProjectList();
        });

        // 保存（SAVE） - タップ:モーダル / 長押し:上書き保存（プレイヤーモードではエディットキー入力モーダルを表示）
        const saveBtn = document.getElementById('save-icon-btn');
        if (saveBtn) {
            let pressTimer;
            const startPress = (e) => {
                // 右クリック等は無視
                if (e.type === 'mousedown' && e.button !== 0) return;
                // プレイヤーモード（locked）では長押しタイマーを開始しない
                if (saveBtn.classList.contains('locked')) return;

                pressTimer = setTimeout(() => {
                    pressTimer = null;
                    // 長押しイベント発生 → 上書き保存
                    AppProject.saveProject();
                }, 800); // 800ms長押し
            };

            const cancelPress = () => {
                if (pressTimer) {
                    clearTimeout(pressTimer);
                    pressTimer = null;
                }
            };

            const endPress = (e) => {
                // プレイヤーモードではエディットキー入力モーダルを表示（SAVEは実行しない）
                if (saveBtn.classList.contains('locked')) {
                    if (pressTimer) {
                        clearTimeout(pressTimer);
                        pressTimer = null;
                    }
                    this.showEditKeyModal();
                    return;
                }
                if (pressTimer) {
                    // タイマーが残っている＝短押し → セーブ/エクスポートモーダル
                    clearTimeout(pressTimer);
                    pressTimer = null;
                    AppProject.showSaveAsModal();
                }
            };

            // マウスイベント
            saveBtn.addEventListener('mousedown', startPress);
            saveBtn.addEventListener('mouseup', endPress);
            saveBtn.addEventListener('mouseleave', cancelPress);

            // タッチイベント
            saveBtn.addEventListener('touchstart', (e) => {
                e.preventDefault(); // クリックイベント重複防止
                startPress(e);
            }, { passive: false });
            saveBtn.addEventListener('touchend', (e) => {
                e.preventDefault();
                endPress(e);
            });
            saveBtn.addEventListener('touchcancel', cancelPress);
        }

        // 名前をつけて保存モーダル初期化
        AppProject.initSaveAsModal();

        // 共有ボタン
        const shareBtn = document.getElementById('share-icon-btn');
        // 共有イベントは一度だけバインド
        AppShare.bindShareSimpleEvents();
        if (typeof AppArcadePanel !== 'undefined') AppArcadePanel.init();
        shareBtn?.addEventListener('click', () => {
            this.projectData.palette = this.nesPalette.slice();
            AppShare._shareLoading = false;

            // 既存の公開IDがあればURLをセット（ただし Firebase保存は行わない）
            const existingId = this.projectData?.meta?.shareId;
            App._shareUrl = existingId ? Share.createShortUrl(existingId) : null;

            // Remix OKのチェック状態復元
            const remixOkCheckbox = document.getElementById('share-remix-ok');
            if (remixOkCheckbox) {
                remixOkCheckbox.checked = !!this.projectData?.meta?.remixOK;
            }

            // ARCADE登録の復元（UIはON=登録する）
            //  ・公開済み（shareIdあり）：従来通り arcadeOff の反転
            //  ・未公開（初回公開前）：デフォルトOFF、ユーザーが一度でも選択していれば arcadeOff の反転
            const arcadeOnCheckbox = document.getElementById('share-arcade-on');
            if (arcadeOnCheckbox) {
                const hasShareId = !!this.projectData?.meta?.shareId;
                if (hasShareId) {
                    arcadeOnCheckbox.checked = !this.projectData?.meta?.arcadeOff;
                } else {
                    arcadeOnCheckbox.checked = this.projectData?.meta?.arcadeOff === false;
                }
            }

            // ARCADE情報（コメント・サムネ）を projectData から読み込む
            if (typeof AppArcadePanel !== 'undefined') {
                AppArcadePanel.loadFromProject();
            }

            document.getElementById('share-dialog').classList.remove('hidden');
            AppShare.updateShareStatus();
            AppShare.updateArcadeInfoVisibility();
        });

        // ARCADEボタン → ARCADE画面へ遷移
        const arcadeBtn = document.getElementById('arcade-icon-btn');
        arcadeBtn?.addEventListener('click', () => {
            if (arcadeBtn.classList.contains('locked')) {
                this.showEditKeyModal();
                return;
            }
            this.switchScreen('arcade');
        });


        // ナビゲーション切り替え（グレーアウト時はエディットキーモーダルを表示）
        const screens = ['play', 'paint', 'stage', 'sound'];
        screens.forEach(screen => {
            const btn = document.getElementById(`nav-${screen}-btn`);
            btn?.addEventListener('click', () => {
                // グレーアウト中はエディットキーモーダルを表示
                if (btn.classList.contains('locked')) {
                    this.showEditKeyModal();
                    return;
                }
                this.switchScreen(screen);
                // アイコンのアクティブ状態更新
                document.querySelectorAll('#toolbar-nav .toolbar-icon').forEach(b => b.classList.remove('active-nav'));
                btn.classList.add('active-nav');
            });
        });

        // ファイルツールバーのグレーアウトボタンにもエディットキーモーダルを設定
        ['save-icon-btn', 'share-icon-btn'].forEach(id => {
            const btn = document.getElementById(id);
            if (!btn) return;
            // 既存のイベントの前にキャプチャフェーズで割り込み
            btn.addEventListener('click', (e) => {
                if (btn.classList.contains('locked')) {
                    e.stopImmediatePropagation();
                    this.showEditKeyModal();
                }
            }, true); // captureフェーズ
        });

        // エディットキーモーダル初期化
        this.initEditKeyModal();

        // ローカライズボタン初期化
        AppI18N.initLangBtn();
    },

    updateGameInfo() {
        const titleInput = document.getElementById('game-title');
        const authorInput = document.getElementById('game-author');
        const isCreator = !this.isPlayOnlyMode;

        // モードclassを設定（CSSがラベル・"by"の表示を切替）
        const pushUi = document.getElementById('push-start-ui');
        if (pushUi) {
            pushUi.classList.toggle('creator-mode', isCreator);
            pushUi.classList.toggle('player-mode', !isCreator);
        }

        if (titleInput && this.projectData) {
            const name = this.projectData.meta.name || 'NEW GAME';
            titleInput.value = name;
            titleInput.readOnly = !isCreator;
            titleInput.style.cursor = isCreator ? 'text' : 'default';
            titleInput.classList.toggle('is-default', isCreator && name === 'NEW GAME');
            this._bindPlayInlineEdit(titleInput, 'title');
        }
        if (authorInput && this.projectData) {
            const author = this.projectData.meta.author || 'You';
            authorInput.value = author;
            authorInput.readOnly = !isCreator;
            authorInput.style.cursor = isCreator ? 'text' : 'default';
            authorInput.classList.toggle('is-default', isCreator && author === 'You');
            this._bindPlayInlineEdit(authorInput, 'author');
        }

        // いいね数はプレイヤーモード時のみ表示
        const gid = this._sharedGameId || this.projectData?.meta?.shareId;
        const likesDisplay = document.getElementById('game-likes-display');
        if (isCreator) {
            if (likesDisplay) likesDisplay.classList.add('hidden');
        } else if (gid) {
            this.fetchAndShowLikes(gid);
        } else {
            this.updateLikesDisplay(0);
        }

        // リミックス元（原作者）情報の表示（リミックス元がない場合は非表示、原作の行は空欄）
        const remixInfoDisplay = document.getElementById('game-remix-info');
        const origTitle = document.getElementById('game-original-title');
        const origAuthor = document.getElementById('game-original-author');

        const hasRemixSource = !!(this.projectData?.meta?.originalAuthor);
        if (remixInfoDisplay && origTitle && origAuthor && hasRemixSource) {
            origTitle.textContent = this.projectData.meta.originalTitle || 'Unknown';
            origAuthor.textContent = this.projectData.meta.originalAuthor;
            remixInfoDisplay.classList.remove('hidden');

            const origShareId = this.projectData.meta.originalShareId;
            const remixLinkWrap = document.getElementById('remix-link-wrap');
            if (origShareId && remixLinkWrap) {
                remixLinkWrap.onclick = async () => {
                    const available = await Share.isGameAvailable(origShareId);
                    if (available === true) {
                        window.open(Share.createShortUrl(origShareId), '_blank');
                    } else if (available === false) {
                        App.showToast(AppI18N.t('U557'));
                    } else {
                        App.showToast(AppI18N.t('U558'));
                    }
                };
            } else if (remixLinkWrap) {
                remixLinkWrap.onclick = null;
            }
        } else if (remixInfoDisplay) {
            remixInfoDisplay.classList.add('hidden');
        }
    },

    // PLAY画面Canvasのタイトル/クリエイター名インライン編集（クリエイターモードのみ）
    _bindPlayInlineEdit(input, field) {
        const isTextarea = input.tagName === 'TEXTAREA';

        // タイトルは最大2行（\n 1つまで）に正規化
        const clampTitle = (s) => {
            const idx = s.indexOf('\n');
            if (idx < 0) return s;
            const rest = s.substring(idx + 1).replace(/\n/g, '');
            return s.substring(0, idx) + '\n' + rest;
        };

        // サイズ自動調整（タイトル=行数（\n有無）で1/2行, クリエイター=幅）
        const autoResize = () => {
            if (isTextarea) {
                input.rows = (input.value || '').includes('\n') ? 2 : 1;
            } else {
                input.size = Math.max(3, (input.value || '').length + 1);
            }
        };
        autoResize();

        if (input._playEditBound) return;
        input._playEditBound = true;

        const commit = () => {
            if (input.readOnly) return;
            let raw = (input.value || '');
            if (field === 'title') {
                raw = clampTitle(raw).trim().substring(0, 40);
                const name = raw || 'NEW GAME';
                this.projectData.meta.name = name;
                if (this.projectData.stage) this.projectData.stage.name = name;
            } else {
                raw = raw.replace(/\s+/g, ' ').trim().substring(0, 20);
                this.projectData.meta.author = raw || 'You';
            }
            if (this.currentProjectName && typeof Storage !== 'undefined') {
                Storage.saveProject(this.currentProjectName, this.projectData);
                Storage.save('currentProject', this.projectData);
                if (typeof AppProject !== 'undefined') AppProject._markAutosaveClean();
            }
            this.updateGameInfo();
        };

        input.addEventListener('focus', () => {
            if (input.readOnly) return;
            input.classList.remove('is-default');
        });
        input.addEventListener('input', () => {
            if (field === 'title') {
                const clamped = clampTitle(input.value);
                if (clamped !== input.value) input.value = clamped;
            }
            autoResize();
        });
        input.addEventListener('blur', commit);
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                // タイトル: Enterで改行（1回のみ）、Ctrl/Cmd+Enterで確定
                if (field === 'title' && !e.ctrlKey && !e.metaKey) {
                    // すでに改行が含まれていたら次のEnterを禁止
                    if (input.value.includes('\n')) e.preventDefault();
                    return;
                }
                e.preventDefault();
                input.blur();
            }
            if (e.key === 'Escape') {
                input.value = (field === 'title')
                    ? (this.projectData.meta.name || 'NEW GAME')
                    : (this.projectData.meta.author || 'You');
                autoResize();
                input.blur();
            }
        });
    },

    // いいね数を取得してプレイ画面に表示
    async fetchAndShowLikes(gameId) {
        const count = await Share.getLikes(gameId);
        this._likesCount = count;
        this.updateLikesDisplay(count);
    },

    // いいね数の表示を更新（クリエイター／プレイヤー問わず表示）
    updateLikesDisplay(count) {
        const display = document.getElementById('game-likes-display');
        const countEl = document.getElementById('game-likes-count');
        if (!display || !countEl) return;

        countEl.textContent = count;
        // クリエイターモードではPLAY画面のいいね数を非表示
        if (this.isPlayOnlyMode) {
            display.classList.remove('hidden');
        } else {
            display.classList.add('hidden');
        }

        const resultCount = document.getElementById('result-like-count');
        if (resultCount) resultCount.textContent = count;
        const resultGameLikesCount = document.getElementById('result-likes-count');
        if (resultGameLikesCount) resultGameLikesCount.textContent = count;
    },

    switchScreen(screenName) {
        // もしSoundEditorが再生中なら停止
        if (this.currentScreen === 'sound' && screenName !== 'sound') {
            if (typeof SoundEditor !== 'undefined' && SoundEditor.player?.isPlaying) {
                SoundEditor.stop();
            }
        }

        // PLAYから編集画面へ遷移する際はゲームを停止
        if (this.currentScreen === 'play' && screenName !== 'play') {
            if (typeof GameEngine !== 'undefined') {
                GameEngine.stop();
            }
        }

        this.currentScreen = screenName;

        // 画面切り替え
        document.querySelectorAll('.screen').forEach(s => {
            s.classList.toggle('active', s.id === screenName + '-screen');
        });

        // 横向きPLAYレイアウトの付与/除去（.activeクラス適用後に実行）
        this.adjustViewportScale();

        // ナビアイコンのアクティブ状態を同期（play/paint/stage/sound/arcade）
        const navBtn = screenName === 'arcade'
            ? document.getElementById('arcade-icon-btn')
            : document.getElementById(`nav-${screenName}-btn`);
        if (navBtn) {
            document.querySelectorAll('#toolbar-nav .toolbar-icon').forEach(b => b.classList.remove('active-nav'));
            navBtn.classList.add('active-nav');
        }

        // 各画面の初期化/更新
        this.refreshCurrentScreen();
    },

    refreshCurrentScreen() {
        switch (this.currentScreen) {
            case 'play':
                this.updateGameInfo();
                if (typeof GameEngine !== 'undefined') {
                    GameEngine.showPreview();
                }
                break;
            case 'paint':
                if (typeof SpriteEditor !== 'undefined') {
                    SpriteEditor.refresh();
                }
                break;
            case 'stage':
                if (typeof StageEditor !== 'undefined') {
                    StageEditor.refresh();
                }
                break;
            case 'sound':
                if (typeof SoundEditor !== 'undefined') {
                    SoundEditor.refresh();
                }
                break;
            case 'arcade':
                if (typeof AppArcade !== 'undefined') {
                    AppArcade.show();
                }
                break;
        }
    },

    showToast(message, position = 'center') {
        // 特別なセーブトースト
        if (message === 'セーブしました') {
            const saveToast = document.getElementById('save-toast');
            if (saveToast) {
                saveToast.classList.add('visible');
                setTimeout(() => {
                    saveToast.classList.remove('visible');
                }, 1500);
                return;
            }
        }

        let toast = document.getElementById('app-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'app-toast';
            toast.style.cssText = 'position:fixed;left:50%;opacity:0;transition:opacity 0.3s;pointer-events:none;z-index:9999;text-align:center;';
            document.body.appendChild(toast);
        }
        // 位置とスタイルの切替（center: 画面中央・大きめ、bottom: 下部・小さめ）
        if (position === 'center') {
            toast.style.bottom = '';
            toast.style.top = '50%';
            toast.style.transform = 'translate(-50%, -50%)';
            toast.style.background = 'rgba(0,0,0,0.8)';
            toast.style.color = '#fff';
            toast.style.padding = '18px 28px';
            toast.style.borderRadius = '12px';
            toast.style.fontSize = '18px';
            toast.style.fontWeight = '700';
            toast.style.minWidth = '260px';
            toast.style.maxWidth = '80vw';
            toast.style.boxShadow = '0 6px 24px rgba(0,0,0,0.4)';
            toast.style.lineHeight = '1.4';
        } else {
            toast.style.top = '';
            toast.style.bottom = '80px';
            toast.style.transform = 'translateX(-50%)';
            toast.style.background = 'rgba(0,0,0,0.7)';
            toast.style.color = 'white';
            toast.style.padding = '8px 16px';
            toast.style.borderRadius = '20px';
            toast.style.fontSize = '12px';
            toast.style.fontWeight = '';
            toast.style.minWidth = '';
            toast.style.maxWidth = '';
            toast.style.boxShadow = '';
            toast.style.lineHeight = '';
        }
        toast.textContent = message;
        toast.style.opacity = '1';
        const duration = position === 'center' ? 2500 : 2000;
        setTimeout(() => {
            toast.style.opacity = '0';
        }, duration);
    },

};

// AppI18N / AppDialogs への後方互換プロキシ
Object.defineProperty(App, 'I18N', { get: () => AppI18N.I18N });
Object.defineProperty(App, 'currentLang', {
    get: () => AppI18N.currentLang,
    set: (v) => { AppI18N.currentLang = v; }
});
App.applyLang       = ()                   => AppI18N.applyLang();
App.showAlert       = (msg, sub, ok)       => AppDialogs.showAlert(msg, sub, ok);
App.showConfirm     = (msg, sub, ok, ng)   => AppDialogs.showConfirm(msg, sub, ok, ng);
App.showActionMenu  = (title, actions)     => AppDialogs.showActionMenu(title, actions);

// AppProject への後方互換プロキシ
App.generateEditKey   = ()         => AppProject.generateEditKey();
App.create2DArray     = (w, h, v)  => AppProject.create2DArray(w, h, v);
App.hasUnsavedChanges = ()         => AppProject.hasUnsavedChanges();
App.saveProject       = ()         => AppProject.saveProject();
App.loadProject       = (name)     => AppProject.loadProject(name);
App.exportProject     = (f)        => AppProject.exportProject(f);
App.importProject     = (file)     => AppProject.importProject(file);

// ロゴ3回タップで隠しマニュアルを開く
function initLogoManualTrigger() {
    const logo = document.getElementById('play-logo');
    if (!logo) return;
    let tapCount = 0;
    let tapTimer = null;
    const TAP_WINDOW_MS = 800;
    logo.style.pointerEvents = 'auto';
    logo.style.cursor = 'pointer';
    logo.addEventListener('click', () => {
        tapCount++;
        clearTimeout(tapTimer);
        if (tapCount >= 3) {
            tapCount = 0;
            window.open('docs/', '_blank');
            return;
        }
        tapTimer = setTimeout(() => { tapCount = 0; }, TAP_WINDOW_MS);
    });
}

// DOMContentLoaded
document.addEventListener('DOMContentLoaded', () => {
    App.init();
    initLogoManualTrigger();
});
