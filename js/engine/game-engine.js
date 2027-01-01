/**
 * PixelGameKit - ゲームエンジン（Start/Pause対応）
 */

const GameEngine = {
    canvas: null,
    ctx: null,
    animationId: null,
    isRunning: false,
    isPaused: false,
    hasStarted: false,

    player: null,
    enemies: [],
    projectiles: [],
    items: [],
    gimmickBlocks: [],
    ladderTiles: null, // はしごタイルの座標Set
    damageTiles: null, // ダメージタイル（トゲ）の座標Set（key: "x,y"）
    signTiles: null, // 看板タイルの座標Map（key: "x,y", value: {message, once, originX, originY, size}）
    lastSignTileKey: null, // 直前に発火した看板タイル（離れるまで再発火しない）
    signMessageActive: false, // 看板メッセージ表示中
    signMessageText: null, // 表示中のメッセージ文字列
    doorTiles: null, // とびらタイルの座標Map（key: "x,y", value: spriteData）
    doorFlashTiles: [], // とびら白点滅エフェクト
    doorAnimating: false, // とびら演出中フラグ

    GRAVITY: 0.5,
    TILE_SIZE: 16,

    // カメラ
    camera: { x: 0, y: 0 },

    // タイトル画面
    titleState: 'title', // 'title', 'wipe', 'playing', 'clear', 'gameover'
    wipeTimer: 0,
    titleBlinkTimer: 0,
    gameOverTimer: 0,
    clearTimer: 0,

    // タイルアニメーション用フレームカウンター
    tileAnimationFrame: 0,

    // 固定タイムステップ用（60Hz でゲーム進行を一定化。高リフレッシュレート端末での高速化を防ぐ）
    _lastFrameTime: 0,
    _frameAccumulator: 0,

    // BGM再生
    gameBgmPlayer: null,   // ゲームBGM再生用BgmPlayerインスタンス
    currentBgmType: null,  // 'stage', 'invincible', 'clear', 'gameover', 'boss'

    // ボス演出
    bossSpawned: false,        // ボスが画面に出現したか
    bossSequencePhase: null,   // 'fadeout', 'silence', null (出現演出)
    bossSequenceTimer: 0,      // 演出タイマー
    bossEnemy: null,           // ボスエネミー参照
    bossDefeatPhase: null,     // 'silence', 'clear', null (撃破演出)
    bossDefeatTimer: 0,        // 撃破演出タイマー

    // リスタート長押しUI
    restartBlink: false,
    restartProgress: 0,

    init() {
        this.canvas = document.getElementById('game-canvas');
        if (!this.canvas) return;
        this.ctx = this.canvas.getContext('2d');

        // 描画エンジン初期化
        this.renderer = new GameRenderer(this);

        // 物理演算エンジン初期化
        this.physics = new GamePhysics(this);

        // タイトル画面のキャンバスタップでゲーム開始（STARTボタンが反応しない場合のフォールバック）
        // クリエイターモードでは編集中の誤タップ防止のため無効化
        this.canvas.addEventListener('pointerdown', () => {
            if (this.titleState !== 'title' || typeof App === 'undefined' || App.currentScreen !== 'play') return;
            if (!App.isPlayOnlyMode) return; // クリエイターモードはSTARTボタン経由のみ
            if (typeof NesAudio !== 'undefined') NesAudio.ensureContext();
            this.togglePause();
        });

    },

    start() {
        if (this.isRunning) return;

        this.isRunning = true;
        this.isPaused = false;
        this.hasStarted = true;
        this.startMessageTimer = 90; // START!表示時間（1.5秒）
        this.resize();
        this.initGame();

        this._scheduleLoop();
    },

    stop() {
        this.isRunning = false;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
        this.stopBgm();
    },

    // 一時停止トグル（Startボタン用）
    togglePause() {
        // 看板メッセージ表示中はSTART無効
        if (this.signMessageActive) return;
        // クリア・ゲームオーバー・リザルト中はポーズ機能を無効化
        if (this.titleState === 'clear' || this.titleState === 'gameover' || this.titleState === 'result') {
            return;
        }

        if (this.titleState === 'title') {
            // タイトル画面から開始
            this.startFromTitle();
            return;
        }

        if (!this.hasStarted) {
            this.start();
            return;
        }

        if (this.isPaused) {
            this.isPaused = false;
            if (!this.isRunning) {
                this.isRunning = true;
                this._scheduleLoop();
            }
        } else if (this.isRunning) {
            // PAUSE 文字が描かれる直前のフレームをサムネ用に確保する
            // （プレイヤーが最高の瞬間で一時停止 → 取得したいユースケース対応）
            if (typeof AppThumbnail !== 'undefined' && this.titleState === 'playing') {
                AppThumbnail.captureFromCanvas(this.canvas);
                this._lastThumbCaptureAt = performance.now();
            }
            this.isPaused = true;
            this.renderer.render(); // PAUSE表示のため再描画
            if (this.player) this.player.playSE('pause');
        }
    },

    startFromTitle() {
        // プレイヤーが未配置の場合はアラートを出して開始しない
        if (!this.player) {
            const isCreator = typeof App !== 'undefined' && !App.isPlayOnlyMode;
            const key = isCreator ? 'U601' : 'U602';
            const fallback = isCreator
                ? 'プレイヤーがステージに配置されていません'
                : 'このゲームはまだ遊べません';
            const msg = (typeof AppI18N !== 'undefined' && AppI18N.t)
                ? AppI18N.t(key)
                : fallback;
            if (typeof App !== 'undefined' && App.showToast) {
                App.showToast(msg, 'center');
            } else if (typeof AppDialogs !== 'undefined' && AppDialogs.showAlert) {
                AppDialogs.showAlert(msg);
            } else {
                alert(msg);
            }
            return;
        }

        // iOS対応: ユーザー操作中（タップ直後）にすべてのAudioContextを起動
        if (typeof NesAudio !== 'undefined') {
            NesAudio.ensureContext();
        }
        if (!this.gameBgmPlayer) {
            this.gameBgmPlayer = new BgmPlayer();
        }
        this.gameBgmPlayer.init();

        // ゲーム状態を完全リセット
        this.initGame();

        // カメラをプレイヤー初期位置に設定
        if (this.player) {
            const stage = App.projectData.stage;
            const viewWidth = this.canvas.width / this.TILE_SIZE;
            const viewHeight = this.canvas.height / this.TILE_SIZE;
            this.camera.x = this.player.x - viewWidth / 2 + 0.5;
            this.camera.y = this.player.y - viewHeight / 2 + 0.5;
            this.camera.x = Math.max(0, Math.min(this.camera.x, stage.width - viewWidth));
            this.camera.y = Math.max(0, Math.min(this.camera.y, stage.height - viewHeight));
        }

        // ワイプ開始
        document.getElementById('push-start-ui')?.classList.add('hidden');
        this.titleState = 'wipe';
        this.wipeTimer = 0;
        this.isRunning = true;
        this.hasStarted = true;
        this._scheduleLoop();
    },

    // リスタート（Startボタン長押し用）
    restart() {
        this.stop();
        this.hasStarted = false;
        this.isPaused = false;
        this.titleState = 'title';
        this.wipeTimer = 0;
        this.initGame();
        this.resize();
        this.renderer.renderTitleScreen();
    },

    // プレビュー表示（ゲーム開始前）
    showPreview() {
        // 既存のループがあれば停止
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }

        this.isRunning = false;
        this.isPaused = false;
        this.titleState = 'title';
        this.resize();
        this.initGame();

        // カメラをプレイヤー位置に設定（残像防止）
        if (this.player) {
            const stage = App.projectData.stage;
            const viewWidth = this.canvas.width / this.TILE_SIZE;
            const viewHeight = this.canvas.height / this.TILE_SIZE;
            this.camera.x = this.player.x - viewWidth / 2 + 0.5;
            this.camera.y = this.player.y - viewHeight / 2 + 0.5;
            this.camera.x = Math.max(0, Math.min(this.camera.x, stage.width - viewWidth));
            this.camera.y = Math.max(0, Math.min(this.camera.y, stage.height - viewHeight));
        }

        // ゲーム画面を一度レンダリングしてキャッシュ（残像防止）
        this.renderer.renderGameScreen();

        // タイトル画面表示
        this.renderer.renderTitleScreen();
    },

    resize() {
        if (!this.canvas) return;

        // TILE_BASE は常に16固定（this.TILE_SIZEはresize後に32になるため、
        // 複数回呼び出しで 16→32→64... と倍増するバグを防ぐ）
        const TILE_BASE = 16;
        const scale = 2;

        // 横向きPLAYレイアウト時はCSSキャンバスが縮小されるが、
        // 表示タイル数（ステージ見渡し範囲）は縦画面基準を維持する
        const app = document.getElementById('app');
        const refSize = app?.classList.contains('landscape-play')
            ? Math.min(window.innerWidth, window.innerHeight) // 短辺=縦画面幅相当
            : this.canvas.clientWidth;

        const viewTiles = Math.floor(refSize / (TILE_BASE * scale));
        this.canvas.width  = viewTiles * TILE_BASE * scale;
        this.canvas.height = viewTiles * TILE_BASE * scale;
        this.TILE_SIZE = TILE_BASE * scale; // 32px（2倍スケール）

        // タイトル画面のDOMオーバーレイ（タイトル/作者/いいね等）の文字サイズを
        // canvas CSS幅に連動させる基準値を提供
        const canvasCssWidth = this.canvas.clientWidth || refSize;
        const overlay = document.getElementById('push-start-ui');
        if (overlay) {
            overlay.style.setProperty('--canvas-css-w', canvasCssWidth + 'px');
        }
    },

    initGame() {
        // スプライトキャッシュをクリア（ステージ/スプライト変更の反映）
        if (this.renderer) this.renderer.clearSpriteCache();

        // ステージデータのディープコピーを作成（実行中の変更が元データに影響しないように）
        this.stageData = JSON.parse(JSON.stringify(App.projectData.stage));
        const stage = this.stageData;
        const templates = App.projectData.templates || [];



        // プレイヤーとエネミーの位置をテンプレートとステージから検索
        let playerPos = null;
        const enemyPositions = [];

        // 基本プレイヤー: テンプレート配列内の最初の player
        const basePlayerIdx = templates.findIndex(t => t.type === 'player');

        // スプライトIDからテンプレートを検索するマップ（旧形式互換）
        const spriteToTemplate = {};
        templates.forEach((template, index) => {
            const spriteIdx = template?.sprites?.idle?.frames?.[0] ?? template?.sprites?.main?.frames?.[0];
            if (spriteIdx !== undefined) {
                spriteToTemplate[spriteIdx] = template;
            }
        });

        // ヘルパー: tileIdからテンプレートを取得
        const getTemplateFromTileId = (tileId) => {
            if (tileId >= 100) {
                // テンプレートIDベース（新形式）
                const idx = tileId - 100;
                return { template: templates[idx], templateIdx: idx };
            } else if (tileId >= 0) {
                // スプライトIDベース（旧形式）
                const template = spriteToTemplate[tileId];
                const idx = templates.indexOf(template);
                return { template, templateIdx: idx >= 0 ? idx : undefined };
            }
            return { template: null, templateIdx: undefined };
        };

        // ステージ上のタイルからプレイヤー・エネミーを検索
        // 変身アイテム用（プレイヤーentityのうち基本以外）
        const transformItemPositions = [];

        // 1. Entities配列から検索（推奨）
        if (stage.entities) {
            stage.entities.forEach(ent => {
                const template = templates[ent.templateId];
                if (template) {
                    if (template.type === 'player') {
                        if (basePlayerIdx >= 0 && ent.templateId === basePlayerIdx && !playerPos) {
                            playerPos = { x: ent.x, y: ent.y, template, templateIdx: ent.templateId };
                        } else if (basePlayerIdx >= 0 && ent.templateId !== basePlayerIdx) {
                            transformItemPositions.push({ x: ent.x, y: ent.y, template, templateIdx: ent.templateId });
                        }
                    } else if (template.type === 'enemy') {
                        enemyPositions.push({ x: ent.x, y: ent.y, template, templateIdx: ent.templateId, behavior: template.config?.move || 'idle' });
                    }
                }
            });
        }

        if (stage && stage.layers && stage.layers.fg) {
            for (let y = 0; y < stage.height; y++) {
                for (let x = 0; x < stage.width; x++) {
                    const tileId = stage.layers.fg[y][x];
                    if (tileId >= 0) {
                        const { template, templateIdx } = getTemplateFromTileId(tileId);
                        if (template) {
                            if (template.type === 'player') {
                                if (basePlayerIdx >= 0 && templateIdx === basePlayerIdx && !playerPos) {
                                    playerPos = { x, y, template, templateIdx };
                                } else if (basePlayerIdx >= 0 && templateIdx !== basePlayerIdx) {
                                    transformItemPositions.push({ x, y, template, templateIdx });
                                }
                            } else if (template.type === 'enemy') {
                                enemyPositions.push({ x, y, template, templateIdx, behavior: template.config?.move || 'idle' });
                            }
                        }
                    }
                }
            }
        }

        // プレイヤー初期化（ステージ上に配置されている場合のみ）
        if (playerPos) {
            this.player = new Player(playerPos.x, playerPos.y, playerPos.template, playerPos.templateIdx);
        } else {
            this.player = null;
        }

        // エネミー初期化（templateIdxを渡す）
        this.enemies = enemyPositions.map(pos =>
            new Enemy(pos.x, pos.y, pos.template, pos.behavior, pos.templateIdx)
        );

        // ボス状態リセット＆ボス敵をfrozen状態に
        this.bossSpawned = false;
        this.bossSequencePhase = null;
        this.bossSequenceTimer = 0;
        this.bossDefeatPhase = null;
        this.bossDefeatTimer = 0;
        this.bossEnemy = null;
        this.enemies.forEach(enemy => {
            // ボスは初期状態frozen（出現演出で解除）
            if (enemy.template?.config?.isBoss) {
                enemy.frozen = true;
            } else {
                // 通常敵：BGまたはFGレイヤーにブロック（material）がある場合はfrozen
                const ex = Math.floor(enemy.x);
                const ey = Math.floor(enemy.y);
                const stage = this.stageData;
                let isCovered = false;

                // Helper to check if a tile is a blocking material (with collision)
                const isBlock = (tileId) => {
                    if (tileId === undefined || tileId < 0) return false;
                    const { template } = getTemplateFromTileId(tileId);
                    // materialタイプで当たり判定ありの場合のみブロックとみなす
                    if (template && template.type === 'material') {
                        // はしご・とびらは通り抜け可能なのでブロック扱いしない
                        if (template.config?.gimmick === 'ladder' || template.config?.gimmick === 'door' || template.config?.gimmick === 'sign') return false;
                        return template.config?.collision !== false;
                    }
                    // テンプレートがない場合（ただのタイル）は当たり判定なしとみなす
                    return false;
                };

                // Check BG
                if (stage.layers.bg && isBlock(stage.layers.bg[ey]?.[ex])) {
                    isCovered = true;
                }

                // Check FG (only if material, do not freeze if covered by item)
                if (!isCovered && stage.layers.fg && isBlock(stage.layers.fg[ey]?.[ex])) {
                    isCovered = true;
                }

                if (isCovered) {
                    enemy.frozen = true;
                }
            }
        });

        // プロジェクタイルとアイテムをリセット
        this.projectiles = [];
        this.items = [];
        this.particles = []; // パーティクルシステム
        this.breakableTiles = new Map(); // 耐久度管理 (key: "x,y", value: life)
        this.destroyedTiles = new Set(); // 破壊されたタイルの一時管理 (key: "x,y")
        this.damagingTiles  = new Map(); // ダメージ点滅タイマー (key: "x,y", value: timer)

        // スコア初期化
        this.score = 0;
        this.newHighScore = false; // 今回のプレイで更新したか
        this._highScoreSubmitted = false; // 今回のリザルトで送信済みか

        // ハイスコア読み込み：公開済み（shareId あり）→ Firebase の値、それ以外は 0
        this.highScore = 0;
        this.highScoreName = '';
        const gameId = App._sharedGameId || App.projectData?.meta?.shareId;
        if (gameId) {
            const cached = ShareHighScore.getCached(gameId);
            if (cached) {
                this.highScore = cached.score;
                this.highScoreName = cached.name;
            } else {
                ShareHighScore.fetch(gameId).then(res => {
                    if (res) {
                        this.highScore = Math.max(this.highScore, res.score);
                        this.highScoreName = res.name;
                    }
                });
            }
        }

        // ゲームオーバー待機状態をリセット
        this.gameOverPending = false;
        this.gameOverWaitTimer = 0;
        this.timeUpTriggered = false;

        // クリア条件関連
        this.isCleared = false;
        this.allEnemiesSpawned = true; // 初期状態では全敵がスポーン済みとみなす
        this.totalClearItems = 0; // クリアアイテム総数
        this.collectedClearItems = 0; // 取得済みクリアアイテム数

        // タイマー関連
        const timeLimit = stage.timeLimit || 0;
        this.remainingTime = timeLimit; // 残り時間（秒）
        this.frameCounter = 0; // フレームカウンター（60FPSで1秒）
        this.hasTimeLimit = timeLimit > 0;

        // ステージ上のアイテムを検索
        // 重複防止用のSet（座標をキーとして使用）
        const processedItemPositions = new Set();

        // アイテムのスプライトサイズから当たり判定サイズを算出（32x32→2.0, 16x16→1.0）
        const getItemSize = (spriteIdx) => (App.projectData?.sprites?.[spriteIdx]?.size === 2 ? 2 : 1);

        // 0. 変身アイテム（変身プレイヤーentity）を追加
        const processedTransformPositions = new Set();
        transformItemPositions.forEach(pos => {
            const posKey = `${Math.floor(pos.x)},${Math.floor(pos.y)}`;
            if (processedTransformPositions.has(posKey)) return;
            processedTransformPositions.add(posKey);
            processedItemPositions.add(posKey);
            const spriteIdx = pos.template.sprites?.transformItem?.frames?.[0]
                ?? pos.template.sprites?.idle?.frames?.[0]
                ?? pos.template.sprites?.main?.frames?.[0];
            const itemSize = getItemSize(spriteIdx);
            this.items.push({
                x: pos.x,
                y: pos.y,
                width: itemSize,
                height: itemSize,
                template: pos.template,
                templateIdx: pos.templateIdx,
                spriteIdx: spriteIdx,
                itemType: 'transform',
                transformTarget: pos.templateIdx,
                collected: false
            });
        });

        // 1. Entities配列から（優先）
        if (stage.entities) {
            stage.entities.forEach(ent => {
                const template = templates[ent.templateId];
                if (template && template.type === 'item') {
                    const spriteIdx = template.sprites?.idle?.frames?.[0] ?? template.sprites?.main?.frames?.[0];
                    const itemType = template.config?.itemType || 'coin';

                    // 座標をキーとして記録
                    const posKey = `${Math.floor(ent.x)},${Math.floor(ent.y)}`;
                    processedItemPositions.add(posKey);

                    const itemSize = getItemSize(spriteIdx);
                    this.items.push({
                        x: ent.x,
                        y: ent.y,
                        width: itemSize,
                        height: itemSize,
                        template: template,
                        templateIdx: ent.templateId,
                        spriteIdx: spriteIdx,
                        itemType: itemType,
                        collected: false
                    });
                    // クリア条件アイテムカウント
                    if (itemType === 'clear') {
                        this.totalClearItems++;
                    }
                }
            });
        }

        // 2. layers.fgから（エンティティで未処理の位置のみ）
        if (stage && stage.layers && stage.layers.fg) {
            for (let y = 0; y < stage.height; y++) {
                for (let x = 0; x < stage.width; x++) {
                    const posKey = `${x},${y}`;
                    // 既にentitiesで処理済みならスキップ
                    if (processedItemPositions.has(posKey)) {
                        continue;
                    }

                    const tileId = stage.layers.fg[y][x];
                    if (tileId >= 0) {
                        const { template, templateIdx } = getTemplateFromTileId(tileId);
                        if (template && template.type === 'item') {
                            const spriteIdx = template.sprites?.idle?.frames?.[0] ?? template.sprites?.main?.frames?.[0];
                            const itemType = template.config?.itemType || 'coin';
                            const itemSize = getItemSize(spriteIdx);
                            this.items.push({
                                x: x,
                                y: y,
                                width: itemSize,
                                height: itemSize,
                                template: template,
                                templateIdx: templateIdx,
                                spriteIdx: spriteIdx,
                                itemType: itemType,
                                collected: false
                            });
                            // クリアアイテムをカウント
                            if (itemType === 'clear') {
                                this.totalClearItems++;
                            }
                        }
                    }
                }
            }
        }
        // はしごタイル初期化（ギミックブロック初期化より前に実行）
        this.ladderTiles = new Set();
        if (stage && stage.layers && stage.layers.fg) {
            for (let y = 0; y < stage.height; y++) {
                for (let x = 0; x < stage.width; x++) {
                    const tileId = stage.layers.fg[y][x];
                    if (tileId >= 0) {
                        const { template: tmpl } = getTemplateFromTileId(tileId);
                        if (tmpl && tmpl.type === 'material' && tmpl.config?.gimmick === 'ladder') {
                            this.ladderTiles.add(`${x},${y}`);
                        }
                    }
                }
            }
        }

        // とびらタイル初期化（スプライトデータも保存）
        this.doorTiles = new Map();
        this.doorFlashTiles = [];
        if (stage && stage.layers && stage.layers.fg) {
            for (let y = 0; y < stage.height; y++) {
                for (let x = 0; x < stage.width; x++) {
                    const tileId = stage.layers.fg[y][x];
                    if (tileId >= 0) {
                        const { template: tmpl } = getTemplateFromTileId(tileId);
                        if (tmpl && tmpl.type === 'material' && tmpl.config?.gimmick === 'door') {
                            // スプライトデータを取得して保存
                            const spriteIdx = tmpl.sprites?.main?.frames?.[0] ?? tmpl.sprites?.idle?.frames?.[0];
                            const spriteData = spriteIdx !== undefined ? App.projectData.sprites[spriteIdx] : null;
                            this.doorTiles.set(`${x},${y}`, { spriteData });
                        }
                    }
                }
            }
        }

        // 巣穴タイル初期化
        this.spawnerTiles = new Map();
        if (stage && stage.layers && stage.layers.fg) {
            for (let y = 0; y < stage.height; y++) {
                for (let x = 0; x < stage.width; x++) {
                    const tileId = stage.layers.fg[y][x];
                    if (tileId >= 0) {
                        const { template: tmpl } = getTemplateFromTileId(tileId);
                        if (tmpl && tmpl.type === 'material' && tmpl.config?.gimmick === 'spawner') {
                            const enemyIdx = tmpl.config.spawnerEnemy ?? templates.findIndex(t => t.type === 'enemy');
                            const enemyTemplate = enemyIdx >= 0 ? templates[enemyIdx] : null;
                            if (enemyTemplate && enemyTemplate.type === 'enemy') {
                                const rate = tmpl.config.spawnerRate ?? 3;
                                const interval = Math.round(300 - (rate - 1) * 50);
                                const nestSpriteIdx = tmpl.sprites?.idle?.frames?.[0];
                                const nestSprite = App.projectData?.sprites?.[nestSpriteIdx];
                                const nestSize = nestSprite?.size === 2 ? 2 : 1;
                                this.spawnerTiles.set(`${x},${y}`, {
                                    x, y,
                                    nestSize,
                                    enemyTemplateIdx: enemyIdx,
                                    enemyTemplate,
                                    behavior: enemyTemplate.config?.move || 'idle',
                                    interval,
                                    maxCount: 3,
                                    timer: 0,
                                    spawnedEnemies: []
                                });
                            }
                        }
                    }
                }
            }
        }
        if (this.spawnerTiles.size > 0) {
            this.allEnemiesSpawned = false;
        }

        // ダメージタイル（トゲ）初期化。fgに静的タイルとして残し、接触座標のSetを作る
        this.damageTiles = new Set();
        if (stage && stage.layers && stage.layers.fg) {
            for (let y = 0; y < stage.height; y++) {
                for (let x = 0; x < stage.width; x++) {
                    const tileId = stage.layers.fg[y][x];
                    if (tileId >= 0) {
                        const { template: tmpl } = getTemplateFromTileId(tileId);
                        if (tmpl && tmpl.type === 'material' && tmpl.config?.gimmick === 'damage') {
                            // 2マス占有タイルは占有セル全てを登録
                            const sprIdx = tmpl.sprites?.idle?.frames?.[0] ?? tmpl.sprites?.main?.frames?.[0];
                            const size = App.projectData?.sprites?.[sprIdx]?.size === 2 ? 2 : 1;
                            for (let dy = 0; dy < size; dy++) {
                                for (let dx = 0; dx < size; dx++) {
                                    this.damageTiles.add(`${x + dx},${y + dy}`);
                                }
                            }
                        }
                    }
                }
            }
        }

        // 看板タイル初期化
        this.signTiles = new Map();
        this.lastSignTileKey = null;
        if (stage && stage.layers && stage.layers.fg) {
            for (let y = 0; y < stage.height; y++) {
                for (let x = 0; x < stage.width; x++) {
                    const tileId = stage.layers.fg[y][x];
                    if (tileId >= 0) {
                        const { template: tmpl } = getTemplateFromTileId(tileId);
                        if (tmpl && tmpl.type === 'material' && tmpl.config?.gimmick === 'sign') {
                            const message = tmpl.config.signMessage || '';
                            const once = !!tmpl.config.signOnce;
                            const sprIdx = tmpl.sprites?.idle?.frames?.[0] ?? tmpl.sprites?.main?.frames?.[0];
                            const size = App.projectData?.sprites?.[sprIdx]?.size === 2 ? 2 : 1;
                            for (let dy = 0; dy < size; dy++) {
                                for (let dx = 0; dx < size; dx++) {
                                    this.signTiles.set(`${x + dx},${y + dy}`, { message, once, originX: x, originY: y, size });
                                }
                            }
                        }
                    }
                }
            }
        }

        // ギミックブロック初期化（はしご、とびら、巣穴は除外。スプリングは片面判定ブロックとして含む）
        this.gimmickBlocks = [];
        if (stage && stage.layers && stage.layers.fg) {
            for (let y = 0; y < stage.height; y++) {
                for (let x = 0; x < stage.width; x++) {
                    const tileId = stage.layers.fg[y][x];
                    if (tileId >= 0) {
                        const { template, templateIdx } = getTemplateFromTileId(tileId);
                        if (template && template.type === 'material' && template.config?.gimmick && template.config.gimmick !== 'none' && template.config.gimmick !== 'ladder' && template.config.gimmick !== 'door' && template.config.gimmick !== 'spawner' && template.config.gimmick !== 'damage' && template.config.gimmick !== 'sign') {
                            this.gimmickBlocks.push({
                                tileX: x,
                                tileY: y,
                                x: x,
                                y: y,
                                tileId: tileId,
                                template: template,
                                templateIdx: templateIdx,
                                gimmick: template.config.gimmick,
                                vx: template.config.gimmick === 'moveH' ? 0.02 : 0,
                                vy: template.config.gimmick === 'moveV' ? 0.02 : 0,
                                state: 'normal',
                                timer: 0
                            });
                            // 実行用ステージデータから元タイルを削除（二重当たり判定防止）
                            stage.layers.fg[y][x] = -1;
                        }
                    }
                }
            }
        }

    },

    // 固定タイムステップでゲームループを駆動するエントリ。
    // 高リフレッシュレート端末（120Hz等）でも、ゲームの進行速度は 60Hz に固定される。
    _scheduleLoop() {
        if (!this.isRunning) return;
        // 既存のrAFがあればキャンセル（二重ループ防止）
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
        // 時間計測をリセット（初回/再開時の巨大な dt を防ぐ）
        this._lastFrameTime = 0;
        this._frameAccumulator = 0;
        this.animationId = requestAnimationFrame((now) => this._tick(now));
    },

    // rAF コールバック: 実時間を蓄積し、16.67ms ごとに gameLoop (1 論理フレーム) を実行
    _tick(now) {
        if (!this.isRunning) return;

        const STEP_MS = 1000 / 60;    // 1 論理フレームの長さ
        const MAX_STEPS = 3;          // 1 rAF あたりの最大ステップ数（スパイラル・オブ・デス防止）
        const MAX_DT_MS = 250;        // タブ非アクティブ復帰等の巨大 dt をクランプ
        const SNAP_TOLERANCE_MS = 1;  // dt スナップの許容誤差

        if (this._lastFrameTime === 0) this._lastFrameTime = now;
        let dt = Math.min(now - this._lastFrameTime, MAX_DT_MS);
        this._lastFrameTime = now;

        // dt スナップ: rAF の微細な揺らぎを吸収し、2ステップ/0ステップが交互に走る
        // ジッターを減らす（120Hz 端末での描画カクつき対策）。
        // 既知の周期（STEP_MS の 1/4, 1/2, 1, 2, 3 倍）に ±1ms 以内なら丸める。
        const SNAP_TARGETS = [STEP_MS / 4, STEP_MS / 2, STEP_MS, STEP_MS * 2, STEP_MS * 3];
        for (let i = 0; i < SNAP_TARGETS.length; i++) {
            if (Math.abs(dt - SNAP_TARGETS[i]) < SNAP_TOLERANCE_MS) {
                dt = SNAP_TARGETS[i];
                break;
            }
        }

        this._frameAccumulator += dt;

        let steps = 0;
        while (this._frameAccumulator >= STEP_MS && steps < MAX_STEPS && this.isRunning) {
            this._frameAccumulator -= STEP_MS;
            steps++;
            this.gameLoop();
        }
        // ステップ上限に達した場合はアキュムレータを捨てる（取り戻し不能な遅延に追従しない）
        if (steps >= MAX_STEPS) this._frameAccumulator = 0;

        if (this.isRunning) {
            this.animationId = requestAnimationFrame((n) => this._tick(n));
        }
    },

    // 1 論理フレーム分の更新+描画（_tick から 60Hz で呼び出される）
    gameLoop() {
        if (!this.isRunning) return;

        // ワイプ演出中
        if (this.titleState === 'wipe') {
            this.wipeTimer++;
            if (this.wipeTimer >= 30) {
                this.titleState = 'playing';
                this.playBgm('stage'); // ステージBGM開始
            }
            this.renderer.renderWipe();
            return;
        }

        // STAGE CLEAR演出中
        if (this.titleState === 'clear') {
            this.clearTimer++;

            // プレイヤーの喜びジャンプ（最初の30フレームで発動）
            if (this.player && this.clearTimer === 1) {
                this.player.startJoyJump();
            }

            // プレイヤーのジャンプ更新（重力と位置のみ）
            if (this.player) {
                this.player.updateJoyJump();
            }

            // ゲーム画面を描画（敵やアイテムは静止）
            this.renderer.render();

            // STAGE CLEARテキストと暗転エフェクト
            this.renderer.renderClearEffect();

            // フェーズ終了: 210フレーム後にリザルトへ（クリエイターモードはSTAGE CLEAR表示後、リザルトをスキップしてPUSH STARTへ）
            if (this.clearTimer >= 210) {
                const app = (typeof window !== 'undefined' && window.App) || (typeof App !== 'undefined' && App);
                if (app && !app.isPlayOnlyMode) {
                    this.stop();
                    this.hasStarted = false;
                    this.titleState = 'title';
                    this.clearTimer = 0;
                    const overlay = document.getElementById('result-overlay');
                    if (overlay) overlay.classList.add('hidden');
                    app.switchScreen('play');
                    return;
                }
                this.titleState = 'result';
                this.renderer.renderResultScreen();
                return;
            }

            return;
        }

        // GAME OVER演出中（ワイプ閉じ→GAME OVER→PUSH START）
        if (this.titleState === 'gameover') {
            this.gameOverTimer++;

            // フェーズ1: 閉じるワイプ（0-30フレーム）
            if (this.gameOverTimer <= 30) {
                this.renderer.renderCloseWipe();
            }
            // フェーズ2: GAME OVER表示（30-150フレーム）
            else if (this.gameOverTimer <= 150) {
                this.renderer.renderGameOverText();
            }
            // フェーズ3: リザルトへ（クリエイターモードはGAME OVER表示後、リザルトをスキップしてPUSH STARTへ）
            else {
                const app = (typeof window !== 'undefined' && window.App) || (typeof App !== 'undefined' && App);
                if (app && !app.isPlayOnlyMode) {
                    this.stop();
                    this.hasStarted = false;
                    this.titleState = 'title';
                    this.gameOverTimer = 0;
                    this.gameOverPending = false;
                    this.timeUpTriggered = false;
                    const overlay = document.getElementById('result-overlay');
                    if (overlay) overlay.classList.add('hidden');
                    app.switchScreen('play');
                    return;
                }
                this.titleState = 'result';
                this.renderer.renderResultScreen(); // DOM表示
                // リザルト中はループ停止（またはresultステートでループ継続して描画のみ？）
                // ここではループを継続させて、resultステート処理に任せる
                return;
            }

            return;
        }

        // リザルト画面
        if (this.titleState === 'result') {
            // ゲーム画面は静止画として描画し続ける（背景）
            this.renderer.render();
            // 特に更新処理はなし（DOMオーバーレイ操作待ち）
            return;
        }

        // 一時停止中はupdateをスキップ（描画は続行）
        if (!this.isPaused && !this.doorAnimating) {
            this.update();

            // タイマー更新（playingの時のみ）
            if (this.titleState === 'playing' && this.hasTimeLimit && !this.isCleared) {
                this.frameCounter++;
                if (this.frameCounter >= 60) { // 60FPSで1秒
                    this.frameCounter = 0;
                    this.remainingTime--;

                    // タイムアウト処理（0到達の瞬間のみ発火）
                    if (this.remainingTime <= 0 && !this.timeUpTriggered && !this.isCleared) {
                        this.remainingTime = 0;
                        this.timeUpTriggered = true;
                        const clearCondition = App.projectData.stage.clearCondition || 'none';
                        if (clearCondition === 'survival') {
                            // サバイバルモード: 時間経過でクリア
                            this.triggerClear();
                        } else if (this.player && !this.player.isDying) {
                            // 通常モード: 通常デッドと同じ回転落下にし、TIME OVER表示へ
                            this.player.playSE('damage');
                            this.player.die();
                        } else if (!this.gameOverPending) {
                            // 保険: プレイヤー不在時はそのままゲームオーバー遷移
                            this.gameOverPending = true;
                            this.gameOverWaitTimer = 30;
                        }
                    }
                }
            }
        }
        this.renderer.render();

        // ARCADE 用サムネイル用に一定間隔でフレームをキャプチャ
        // PAUSE 中は PAUSE 文字が描かれた状態なのでスキップ（pauseGame 側で確保済み）
        if (this.titleState === 'playing' && !this.isPaused && typeof AppThumbnail !== 'undefined') {
            const now = performance.now();
            if (!this._lastThumbCaptureAt || now - this._lastThumbCaptureAt > 5000) {
                AppThumbnail.captureFromCanvas(this.canvas);
                this._lastThumbCaptureAt = now;
            }
        }

        // プレイヤー落下チェック（画面外に出たらゲームオーバーへ）
        if (this.titleState === 'playing' && this.player) {
            const stage = App.projectData.stage;
            const viewHeight = this.canvas.height / this.TILE_SIZE;
            const stageBottom = stage?.height ?? 16;
            const viewBottom = this.camera.y + viewHeight;
            const playerBottom = this.player.y + (this.player.height || 1);

            // ステージ下端より下、または画面下端より下に落ちたらGAME OVER（どちらか早い方で検出）
            const fellBelowStage = playerBottom > stageBottom + 2;
            const fellBelowView = playerBottom > viewBottom + 2;
            if (fellBelowStage || fellBelowView) {
                if (!this.gameOverPending) {
                    this.gameOverPending = true;
                    this.gameOverWaitTimer = 30; // 0.5秒間、画面外に完全に消えた状態を保ってからワイプ開始
                }
            }

            // 敵にやられて死亡し、その飛び上がり・落下演出が完了した場合のGAME OVER処理
            if (this.player && this.player.isDying && this.player.deathTimer > 120) {
                if (!this.gameOverPending) {
                    this.gameOverPending = true;
                    this.gameOverWaitTimer = 0; // ただちにワイプ開始
                }
            }
        }

        // ゲームオーバー待機タイマー処理
        if (this.gameOverPending && this.titleState === 'playing') {
            this.gameOverWaitTimer--;
            if (this.gameOverWaitTimer <= 0) {
                this.titleState = 'gameover';
                this.gameOverTimer = 0;
                this.gameOverPending = false;
                this.playBgm('gameover', false); // ゲームオーバーBGM（ループなし）
            }
        }
    },

    // 看板メッセージウィンドウを表示
    showSignMessage(message) {
        this.signMessageText = message;
        this.signMessageActive = true;
        this.isPaused = true; // ゲームを一時停止
    },

    // 看板メッセージウィンドウを閉じる
    closeSignMessage() {
        this.signMessageActive = false;
        this.signMessageText = null;
        this.isPaused = false; // ゲームを再開
    },

    update() {
        // ボス演出シーケンス処理（BGM演出のみ、ゲームは止めない）
        if (this.bossSequencePhase) {
            this.bossSequenceTimer++;
            if (this.bossSequencePhase === 'fadeout') {
                // フェードアウト（約1秒=60フレーム）
                if (this.bossSequenceTimer >= 60) {
                    this.stopBgm();
                    this.bossSequencePhase = 'silence';
                    this.bossSequenceTimer = 0;
                }
            } else if (this.bossSequencePhase === 'silence') {
                // 無音（1秒=60フレーム）
                if (this.bossSequenceTimer >= 60) {
                    this.playBgm('boss');
                    this.bossSequencePhase = null;
                    this.bossSequenceTimer = 0;
                    // ボスの動きを解禁
                    if (this.bossEnemy) {
                        this.bossEnemy.frozen = false;
                    }
                }
            }
            // ゲーム更新はreturnせず継続する
        }

        // ボス撃破シーケンス処理
        if (this.bossDefeatPhase) {
            this.bossDefeatTimer++;
            if (this.bossDefeatPhase === 'silence') {
                // 無音（1秒=60フレーム）
                if (this.bossDefeatTimer >= 60) {
                    this.bossDefeatPhase = 'waitfall';
                    this.bossDefeatTimer = 0;
                }
            } else if (this.bossDefeatPhase === 'waitfall') {
                // ボスが落ちるのを待つ（deathTimer > 120 または画面外に落下）
                const bossFallen = !this.bossEnemy ||
                    this.bossEnemy.deathTimer > 120 ||
                    this.bossEnemy.y > App.projectData.stage.height + 5;
                if (bossFallen) {
                    this.bossDefeatPhase = null;
                    this.bossDefeatTimer = 0;
                    this.triggerClear(); // クリアシーケンス開始（内部でクリアBGM再生）
                }
            }
            // プレイヤーと敵を更新（落下演出のため）
            if (this.player) {
                this.player.update(this);
                const viewWidth = this.canvas.width / this.TILE_SIZE;
                const viewHeight = this.canvas.height / this.TILE_SIZE;
                this.camera.x = this.player.x - viewWidth / 2 + 0.5;
                this.camera.y = this.player.y - viewHeight / 2 + 0.5;
                const stage = App.projectData.stage;
                this.camera.x = Math.max(0, Math.min(this.camera.x, stage.width - viewWidth));
                this.camera.y = Math.max(0, Math.min(this.camera.y, stage.height - viewHeight));
            }
            // ボスの落下アニメーション更新
            this.enemies.forEach(enemy => enemy.update(this));
            this.updateItems();
            return;
        }

        if (this.isPaused) return;

        // メイン更新ループ
        this.tileAnimationFrame++;

        // ボス出現・撃破管理
        // 1. 中ボス撃破判定（ボス撃破シーケンス中でない時）
        if (this.bossEnemy && this.bossEnemy.isDying && !this.bossDefeatPhase) {
            // 他にボスが残っているか？
            const remainingBosses = this.enemies.filter(e =>
                e.template?.config?.isBoss && !e.isDying && e !== this.bossEnemy && !e.spawned
            );

            if (remainingBosses.length > 0) {
                this.bossEnemy = null; // ボス戦状態解除
                this.bossSpawned = false; // 次のボス用に出現フラグリセット
                this.playBgm('stage');
            } else {
                // 最後のボスは checkClearCondition で処理されるためここでは何もしない
            }
        }

        // 2. ボス出現検知（まだスポーンしていない場合のみ）
        if (!this.bossSpawned && !this.bossEnemy) {
            // 画面内にいて、まだ死んでいないfrozen状態のボスを探す
            const viewWidth = this.canvas.width / this.TILE_SIZE;
            const viewHeight = this.canvas.height / this.TILE_SIZE;

            const nextBoss = this.enemies.find(e =>
                e.template?.config?.isBoss &&
                e.frozen &&
                !e.isDying &&
                e.x >= this.camera.x && e.x < this.camera.x + viewWidth &&
                e.y >= this.camera.y && e.y < this.camera.y + viewHeight
            );

            if (nextBoss) {
                this.bossEnemy = nextBoss;
                this.bossSpawned = true;
                this.bossSequencePhase = 'fadeout';
                this.bossSequenceTimer = 0;
            }
        }

        this.updateSpawners();

        if (this.player) this.player.update(this);

        this.enemies.forEach(enemy => enemy.update(this));

        // プロジェクタイル更新
        this.updateProjectiles();

        // パーティクル更新
        this.renderer.updateParticles();

        // ダメージ点滅タイマー更新
        for (const [key, t] of this.damagingTiles) {
            if (t <= 1) this.damagingTiles.delete(key);
            else this.damagingTiles.set(key, t - 1);
        }

        // アイテム更新（衝突判定含む）
        this.updateItems();

        // ギミックブロック更新
        this.updateGimmickBlocks();

        // 衝突判定（ここでプレイヤーが死亡する場合がある）
        this.physics.checkCollisions();

        // ダメージタイル（トゲ）接触判定
        this.physics.checkDamageTiles();

        // 看板タイル接触判定
        this.physics.checkSignTiles();

        // カメラ更新：衝突判定後に行い、死亡時は固定
        if (this.player && !this.player.isDead) {
            const viewWidth = this.canvas.width / this.TILE_SIZE;
            const viewHeight = this.canvas.height / this.TILE_SIZE;
            this.camera.x = this.player.x - viewWidth / 2 + 0.5;
            this.camera.y = this.player.y - viewHeight / 2 + 0.5;
            const stage = this.stageData || App.projectData.stage;
            this.camera.x = Math.max(0, Math.min(this.camera.x, stage.width - viewWidth));
            this.camera.y = Math.max(0, Math.min(this.camera.y, stage.height - viewHeight));
        }

        this.checkClearCondition();
    },

    updateSpawners() {
        if (this.spawnerTiles.size === 0) return;

        let allDone = true;
        for (const [key, spawner] of this.spawnerTiles) {
            // 破壊された巣穴はスキップ
            if (this.destroyedTiles.has(key)) continue;

            allDone = false;

            // 死んだ敵を参照リストから除外
            spawner.spawnedEnemies = spawner.spawnedEnemies.filter(e => !e.isDying && !e.removed);

            if (spawner.spawnedEnemies.length >= spawner.maxCount) continue;

            if (++spawner.timer < spawner.interval) continue;
            spawner.timer = 0;

            const enemy = new Enemy(
                spawner.x, spawner.y,
                spawner.enemyTemplate,
                spawner.behavior,
                spawner.enemyTemplateIdx
            );
            // 敵スプライトの中心を巣穴の中心に揃える（巣穴・敵のサイズ差を補正）
            const nestSize = spawner.nestSize || 1;
            enemy.x += (nestSize - enemy.width) / 2;
            enemy.y += (nestSize - enemy.height) / 2;
            // プレイヤーがいる方向を向いて出現（歩行・とっしん等の初期進行方向を決定）
            if (this.player) {
                enemy.facingRight = this.player.x > enemy.x;
            }
            enemy.spawned = true;
            this.enemies.push(enemy);
            spawner.spawnedEnemies.push(enemy);
        }

        if (allDone && !this.allEnemiesSpawned) {
            this.allEnemiesSpawned = true;
        }
    },

    updateItems() {
        this.items.forEach(item => {
            if (item.collected) return;

            // ドロップアイテムには重力を適用
            if (item.isDropped) {
                item.vy = (item.vy || 0) + 0.02; // 重力
                if (item.vy > 0.4) item.vy = 0.4; // 最大落下速度

                item.y += item.vy;

                // 着地判定
                const footY = Math.floor(item.y + item.height);
                const tileX = Math.floor(item.x + item.width / 2);
                if (this.physics.getCollision(tileX, footY) === 1) {
                    item.y = footY - item.height;
                    item.vy = 0;
                }
            }

            // プレイヤーとの当たり判定
            if (this.player && !this.player.isDead && !item.collected) {
                // 看板メッセージ表示中は他アイテムを収集しない
                if (this.signMessageActive) return;

                // ブロックに遮られている間は取得不可（露出するまで待つ）
                if (this.physics.isItemOccluded(item)) return;

                if (this.physics.projectileHits(item, this.player)) {
                    item.collected = true;

                    // ボム: 画面上の全敵に1ダメージ＋爆発音
                    if (item.itemType === 'bomb') {
                        this.physics.damageAllEnemiesOnScreen(1);
                        if (this.player) this.player.playSE('explosion');
                    }
                    // 変身: プレイヤー設定を切り替え
                    if (item.itemType === 'transform') {
                        this.player.transform(item.transformTarget);
                    } else {
                        this.player.collectItem(item.itemType);
                    }
                    // クリアアイテムカウント
                    if (item.itemType === 'clear') {
                        this.collectedClearItems = (this.collectedClearItems || 0) + 1;
                    }

                    // スコア加算
                    let pts = 100;
                    if (item.itemType === 'coin') pts = 50;
                    if (item.itemType === 'star' || item.itemType === 'muteki') pts = 500;
                    if (item.itemType === 'weapon') pts = 200;
                    if (item.itemType === 'bomb') pts = 100;
                    if (item.itemType === 'transform') pts = 200;
                    if (item.itemType === 'key') pts = 50;
                    if (item.itemType === 'clear') pts = 1000;
                    this.addScore(pts);
                }
            }
        });

        // とびらチェック（カギ所持時）
        this.physics.checkDoorInteraction();
    },

    updateProjectiles() {
        // 近接は相手の弾を打ち消す（相互・全弾対象）。スナップショットで参照する。
        const playerMelees = this.projectiles.filter(p => p.shotType === 'melee' && p.owner === 'player');
        const enemyMelees  = this.projectiles.filter(p => p.shotType === 'melee' && p.owner === 'enemy');

        this.projectiles = this.projectiles.filter(proj => {
            if (proj._cancelled) return false;
            if (proj.age === undefined) proj.age = 0;
            proj.age++;
            const shotType = proj.shotType || 'straight';

            // 寿命(duration)があれば減少
            if (proj.duration !== undefined) {
                proj.duration--;
                if (proj.duration <= 0) return false;
            }

            // タイプ別の移動処理
            switch (shotType) {
                case 'arc':
                    // やまなり: 重力影響
                    proj.x += proj.vx;
                    proj.vy += 0.01; // 重力
                    proj.y += proj.vy;
                    break;
                case 'rise':
                    proj.y += proj.vy;
                    break;
                case 'drop':
                    // 鳥のフン: 真下に落下
                    proj.y += proj.vy;
                    break;
                case 'boomerang':
                    // ブーメラン: maxRange（ゲージ連動）で折り返し、発射元に戻る
                    if (!proj.returning) {
                        proj.x += proj.vx;
                        proj.y += proj.vy;
                        const outDist = Math.abs(proj.x - proj.startX);
                        if (outDist >= proj.maxRange) {
                            proj.returning = true;
                        }
                    } else {
                        // 復路: 発射元（プレイヤー/敵）を追尾
                        let targetX = proj.startX;
                        let targetY = proj.startY ?? proj.y;
                        if (proj.owner === 'player' && this.player && !this.player.isDying) {
                            targetX = this.player.x + this.player.width / 2;
                            targetY = this.player.y + this.player.height / 2;
                        } else if (proj.owner === 'enemy' && proj.ownerEnemy && !proj.ownerEnemy.isDying) {
                            targetX = proj.ownerEnemy.x + proj.ownerEnemy.width / 2;
                            targetY = proj.ownerEnemy.y + proj.ownerEnemy.height / 2;
                        }
                        const dx = targetX - (proj.x + 0.5);
                        const dy = targetY - (proj.y + 0.5);
                        const dist = Math.sqrt(dx * dx + dy * dy);
                        if (dist < 0.5) {
                            return false;
                        }
                        const speed = proj.baseSpeed ?? (Math.hypot(proj.vx, proj.vy) || 0.2);
                        proj.vx = (dx / dist) * speed;
                        proj.vy = (dy / dist) * speed;
                        proj.x += proj.vx;
                        proj.y += proj.vy;
                    }
                    break;
                case 'pinball':
                    // ピンポン: 壁で反射
                    proj.x += proj.vx;
                    proj.y += proj.vy;
                    break;
                case 'melee':
                    // 近接: オーナー（プレイヤー/敵）に追従
                    if (proj.owner === 'player' && this.player) {
                        proj.x = this.player.x + (this.player.facingRight ? this.player.width : -1);
                        proj.y = this.player.y + this.player.height / 2 - 0.5;
                        proj.facingRight = this.player.facingRight;
                    } else if (proj.owner === 'enemy' && proj.ownerEnemy) {
                        proj.x = proj.ownerEnemy.x + (proj.ownerEnemy.facingRight ? proj.ownerEnemy.width : -1);
                        proj.y = proj.ownerEnemy.y + proj.ownerEnemy.height / 2 - 0.5;
                        proj.facingRight = proj.ownerEnemy.facingRight;
                    }
                    break;
                case 'orbit':
                    // 回転: オーナーの周りを半径2タイルで時計回りに周回
                    {
                        let ownerX, ownerY;
                        if (proj.owner === 'player' && this.player) {
                            ownerX = this.player.x + this.player.width / 2;
                            ownerY = this.player.y + this.player.height / 2;
                        } else if (proj.owner === 'enemy' && proj.ownerEnemy) {
                            ownerX = proj.ownerEnemy.x + proj.ownerEnemy.width / 2;
                            ownerY = proj.ownerEnemy.y + proj.ownerEnemy.height / 2;
                        } else {
                            ownerX = proj.startX + 0.5;
                            ownerY = proj.startY + 0.5;
                        }
                        const orbitRadius = 2.0;
                        const orbitSpeed = 0.05; // ラジアン/フレーム
                        if (proj.orbitAngle === undefined) proj.orbitAngle = 0;
                        proj.orbitAngle += orbitSpeed;
                        proj.x = ownerX + Math.cos(proj.orbitAngle) * orbitRadius - 0.5;
                        proj.y = ownerY + Math.sin(proj.orbitAngle) * orbitRadius - 0.5;
                    }
                    break;
                default:
                    // straight, spread: 通常移動
                    proj.x += proj.vx;
                    proj.y += proj.vy;
            }

            // 飛距離チェック（ブーメラン・近接・回転以外）
            if (shotType !== 'boomerang' && shotType !== 'melee' && shotType !== 'orbit') {
                const dx = proj.x - proj.startX;
                const dy = proj.y - (proj.startY ?? proj.startX);
                const distance = Math.sqrt(dx * dx + dy * dy);
                if (distance >= proj.maxRange) {
                    return false;
                }
            }

            const cx = 0.5;
            const cy = 0.5;

            // 壁との衝突（近接・回転はブロックを貫通）
            if (shotType !== 'melee' && shotType !== 'orbit' && this.physics.getCollision(Math.floor(proj.x + cx), Math.floor(proj.y + cy))) {
                if (shotType === 'pinball' && proj.bounceCount < 4) {
                    // ピンポン: 反射
                    const tileX = Math.floor(proj.x + cx);
                    const tileY = Math.floor(proj.y + cy);
                    const prevX = proj.x - proj.vx;
                    const prevY = proj.y - proj.vy;

                    if (this.physics.getCollision(tileX, Math.floor(prevY + cy)) === 1) {
                        proj.vx = -proj.vx;
                    }
                    if (this.physics.getCollision(Math.floor(prevX + cx), tileY) === 1) {
                        proj.vy = -proj.vy;
                    }
                    proj.bounceCount++;
                    proj.x += proj.vx;
                    proj.y += proj.vy;
                    if (proj.owner === 'player') this.damageTile(tileX, tileY);
                } else if (shotType === 'boomerang') {
                    // ブーメラン: 往路の壁ヒットで折り返し（復路は追尾ロジックが方向を毎フレーム再計算）
                    if (proj.owner === 'player') this.damageTile(Math.floor(proj.x + cx), Math.floor(proj.y + cy));
                    if (!proj.returning) {
                        proj.returning = true;
                    } else {
                        return false;
                    }
                } else {
                    // 通常: 壁に当たったら消滅（プレイヤー武器ならタイルにダメージ）
                    if (proj.owner === 'player') {
                        this.damageTile(Math.floor(proj.x + cx), Math.floor(proj.y + cy));
                    }
                    return false;
                }
            }

            // 近接・回転: タイル貫通だがプレイヤー武器ならタイルにダメージ（クールダウン付き）
            if (proj.owner === 'player' && (shotType === 'melee' || shotType === 'orbit')) {
                if (proj.tileDamageCooldown > 0) {
                    proj.tileDamageCooldown--;
                } else if (this.physics.getCollision(Math.floor(proj.x + cx), Math.floor(proj.y + cy))) {
                    this.damageTile(Math.floor(proj.x + cx), Math.floor(proj.y + cy));
                    proj.tileDamageCooldown = 20;
                }
            }

            // 貫通武器：今フレームの接触敵セットをリセット（前フレームと比較して新規接触を検出）
            if (shotType === 'pinball' || shotType === 'boomerang' || shotType === 'melee') {
                proj.prevTouchingEnemies = proj.touchingEnemies ?? new Set();
                proj.touchingEnemies = new Set();
            }

            // 近接による相殺: 相手の近接プロジェクタイルと重なっていれば消す（相互）
            {
                const opposingMelees = proj.owner === 'player' ? enemyMelees : playerMelees;
                for (const m of opposingMelees) {
                    if (m === proj || m._cancelled) continue;
                    if (this.physics.projectileHits(proj, m)) {
                        if (shotType === 'melee') m._cancelled = true;
                        if (this.player) this.player.playSE('enemyDefeat');
                        return false;
                    }
                }
            }

            // プレイヤーのSHOT → 敵との衝突
            if (proj.owner === 'player') {
                if (this.player && this.player.invincible && !this.player.starPower) {
                    // ダメージ無敵中はスキップ
                } else {
                    for (const enemy of this.enemies) {
                        if (enemy.frozen) continue; // フリーズ中（ボス出現等）は無敵
                        if (!enemy.isDying && this.physics.projectileHits(proj, enemy)) {
                            // 貫通武器：前フレームも接触中なら連続ヒット扱いでスキップ
                            if (shotType === 'pinball' || shotType === 'boomerang' || shotType === 'melee') {
                                proj.touchingEnemies.add(enemy);
                                if (proj.prevTouchingEnemies.has(enemy)) continue;
                            }
                            const fromRight = proj.vx > 0;
                            enemy.takeDamage(fromRight);
                            if (this.player) this.player.playSE('enemyDefeat');
                            if (enemy.lives <= 0) {
                                this.addScore(100);
                            }
                            if (shotType !== 'pinball' && shotType !== 'boomerang' && shotType !== 'melee') {
                                return false;
                            }
                            // ピンポン・ブーメラン・近接は貫通（消えない）
                        }
                    }
                }
            }

            // 敵のSHOT → プレイヤーとの衝突
            if (proj.owner === 'enemy' && this.player && !this.player.isDead) {
                if (this.physics.projectileHits(proj, this.player)) {
                    const fromRight = proj.vx > 0;
                    this.player.takeDamage(fromRight);
                    if (shotType !== 'melee') {
                        return false;
                    }
                    // 近接は消えない（duration または相殺で消滅）
                }
            }

            // 画面外チェック（全プロジェクタイル共通。ステージサイズに基づく）
            const stageWidth = this.stageData ? this.stageData.width : App.projectData.stage.width;
            const stageHeight = this.stageData ? this.stageData.height : App.projectData.stage.height;
            if (proj.y > stageHeight + 5 || proj.y < -5 || proj.x < -5 || proj.x > stageWidth + 5) {
                return false;
            }

            return true;
        });
    },

    updateGimmickBlocks() {
        const stage = this.stageData || App.projectData.stage;
        if (!stage) return;

        this.gimmickBlocks = this.gimmickBlocks.filter(block => {
            const gimmick = block.gimmick;

            // 横移動
            if (gimmick === 'moveH') {
                block.x += block.vx;
                // 障害物チェック
                const nextTileX = block.vx > 0 ? Math.floor(block.x + 1) : Math.floor(block.x);
                if (nextTileX < 0 || nextTileX >= stage.width || this.physics.getCollision(nextTileX, Math.floor(block.y)) === 1) {
                    block.vx = -block.vx;
                    block.x += block.vx * 2;
                }
            }

            // 縦移動
            if (gimmick === 'moveV') {
                block.y += block.vy;
                // 障害物チェック
                const nextTileY = block.vy > 0 ? Math.floor(block.y + 1) : Math.floor(block.y);
                if (nextTileY < 0 || nextTileY >= stage.height || this.physics.getCollision(Math.floor(block.x), nextTileY) === 1) {
                    block.vy = -block.vy;
                    block.y += block.vy * 2;
                }
            }

            // 落下ブロック
            if (gimmick === 'fall') {
                // プレイヤーが上に乗っているかチェック
                if (block.state === 'normal' && this.player) {
                    const playerOnTop =
                        this.player.x + this.player.width > block.x &&
                        this.player.x < block.x + 1 &&
                        Math.abs((this.player.y + this.player.height) - block.y) < 0.15 &&
                        this.player.vy >= 0;
                    if (playerOnTop) {
                        block.state = 'triggered';
                        block.timer = 60; // 1秒待機
                    }
                }

                if (block.state === 'triggered') {
                    block.timer--;
                    if (block.timer <= 0) {
                        block.state = 'shaking';
                        block.timer = 30; // 0.5秒震える
                    }
                }

                if (block.state === 'shaking') {
                    block.timer--;
                    if (block.timer <= 0) {
                        block.state = 'falling';
                        block.vy = 0;
                    }
                }

                if (block.state === 'falling') {
                    block.vy += 0.02; // 重力
                    block.y += block.vy;
                    // 画面外で削除
                    if (block.y > stage.height + 5) {
                        return false;
                    }
                }
            }

            return true;
        });
    },

    // ========== GamePhysics への外部呼び出しラッパー ==========
    // player.js / enemy.js から engine.xxx() として呼ばれるため薄いラッパーを残す

    getCollision(x, y)                        { return this.physics.getCollision(x, y); },
    isOnLadder(x, y, width, height)           { return this.physics.isOnLadder(x, y, width, height); },
    isAtLadderTop(x, y, width, height)        { return this.physics.isAtLadderTop(x, y, width, height); },
    damageTile(tileX, tileY)                  { return this.physics.damageTile(tileX, tileY); },
    isItemOccluded(item)                      { return this.physics.isItemOccluded(item); },

    checkClearCondition() {
        if (this.isCleared) return;
        if (!this.player) return;

        const stage = App.projectData.stage;
        const condition = stage.clearCondition || 'none';

        // サバイバル: 時間経過のみでクリア（updateTimerで処理）、配置物による早期クリアはしない
        if (condition === 'survival') return;

        // 基本ルール: 敵ぜんめつ
        if (condition === 'enemies') {
            if (this.enemies.length === 0 && this.allEnemiesSpawned) {
                this.triggerClear();
                return;
            }
        }

        // 配置ベース（OR条件）: クリアアイテム全取得
        if (this.totalClearItems > 0 && this.collectedClearItems >= this.totalClearItems) {
            this.triggerClear();
            return;
        }

        // 配置ベース（OR条件）: ボス撃破演出シーケンス
        const aliveBosses = this.enemies.filter(e =>
            e.template?.config?.isBoss && !e.isDying && !e.spawned
        );
        const dyingBosses = this.enemies.filter(e =>
            e.template?.config?.isBoss && e.isDying && !e.spawned
        );
        if (aliveBosses.length === 0 && dyingBosses.length > 0 && !this.bossDefeatPhase) {
            this.bossEnemy = dyingBosses[0];
            this.stopBgm();
            this.bossDefeatPhase = 'silence';
            this.bossDefeatTimer = 0;
        }
    },

    triggerClear() {
        if (this.isCleared) return;
        this.isCleared = true;
        this.clearTimer = 0;
        this.titleState = 'clear';
        this.playBgm('clear', false); // クリアBGM開始（ループなし）

        // タイムボーナス
        const timeBonus = Math.floor(this.remainingTime) * 10;
        if (timeBonus > 0) {
            this.addScore(timeBonus);
        }
    },


    // ========== BGM再生（BgmPlayerに委譲） ==========
    playBgm(type, loop = true) {
        // 同じBGMが再生中なら何もしない
        if (this.currentBgmType === type && this.gameBgmPlayer && this.gameBgmPlayer.isPlaying) return;

        this.stopBgm();

        const stage = App.projectData.stage;
        const bgm = stage?.bgm || {};
        const songIdx = parseInt(bgm[type], 10);

        if (isNaN(songIdx) || songIdx < 0) return;

        const songs = App.projectData.songs || [];
        const song = songs[songIdx];
        if (!song) return;

        // BgmPlayerインスタンスを初期化
        if (!this.gameBgmPlayer) {
            this.gameBgmPlayer = new BgmPlayer();
        }
        this.gameBgmPlayer.init();
        this.gameBgmPlayer.resume();

        // ゲームBGM用マスターゲイン（SE対比で音量を下げる）
        if (!this.gameBgmPlayer.outputNode) {
            const ctx = this.gameBgmPlayer.audioCtx;
            const masterGain = ctx.createGain();
            masterGain.gain.value = 0.65;
            masterGain.connect(ctx.destination);
            this.gameBgmPlayer.outputNode = masterGain;
        }

        const trackTypes = ['square', 'square', 'triangle', 'noise'];
        this.currentBgmType = type;

        // isPausedFnでゲームの一時停止と同期
        this.gameBgmPlayer.play(song, trackTypes, 0, null, loop, () => this.isPaused);
    },

    stopBgm() {
        if (this.gameBgmPlayer) {
            this.gameBgmPlayer.stop();
        }
        this.currentBgmType = null;
    },

    // ========== スコア管理 ==========
    addScore(points) {
        // スコア非表示ゲームでは加算もハイスコア処理も行わない
        if (App.projectData.stage.showScore === false) return;

        this.score += points;

        // ハイスコア更新判定（送信はリザルト画面で行う）
        if (this.score > this.highScore) {
            this.highScore = this.score;
            this.newHighScore = true;
        }
    },

    // リザルト画面から「もう一度」を実行する共通処理
    _retryFromResult() {
        const overlay = document.getElementById('result-overlay');
        if (overlay) overlay.classList.add('hidden');
        this.restart();
    },

    // リザルト画面のイベント初期化（一度だけ呼ぶ）
    initResultEvents() {
        const overlay = document.getElementById('result-overlay');
        const shareBtn = document.getElementById('result-share-btn');
        const retryBtn = document.getElementById('result-retry-btn');

        if (shareBtn) {
            shareBtn.addEventListener('click', () => {
                if (App.projectData) {
                    Share.openScoreDialog({
                        score: this.score,
                        title: App.projectData.meta?.name || App.currentProjectName || 'Game',
                        isNewRecord: this.newHighScore,
                        isClear: this.isCleared
                    });
                }
            });
        }

        if (retryBtn) {
            retryBtn.addEventListener('click', () => this._retryFromResult());
        }

        const newBtn = document.getElementById('result-new-btn');
        if (newBtn) {
            newBtn.addEventListener('click', () => {
                if (overlay) overlay.classList.add('hidden');
                this.stop();
                AppProject.showNewGameModal();
            });
        }

        document.addEventListener('keydown', (e) => {
            if (this.titleState !== 'result') return;
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                this._retryFromResult();
            }
        });

        const remixBtn = document.getElementById('result-remix-btn');
        if (remixBtn) {
            remixBtn.addEventListener('click', () => {
                if (!App.projectData) return;
                if (overlay) overlay.classList.add('hidden');
                this.stop();

                // タイトル/クリエイター名 入力モーダルを表示
                AppProject.openTitleAuthorModal({
                    headerKey: 'U404',
                    submitKey: 'U405',
                    initialTitle: 'NEW GAME',
                    initialAuthor: 'You',
                    validateTitleUnique: false,
                    onSubmit: (name, author) => {
                        App.isPlayOnlyMode = false;

                        // 原作者情報の待避（すでにoriginalAuthorがある場合は上書きしない）
                        if (!App.projectData.meta.originalAuthor) {
                            App.projectData.meta.originalAuthor = App.projectData.meta.author || 'Unknown';
                            App.projectData.meta.originalTitle = App.projectData.meta.name || 'Unknown';
                            App.projectData.meta.originalShareId = App.projectData.meta.shareId || App._sharedGameId || '';
                        }

                        // タイトル・作者を新規入力値に更新
                        App.projectData.meta.name = name;
                        App.projectData.stage.name = name;
                        App.projectData.meta.author = author;
                        App.projectData.meta.shareId = null;
                        App._sharedGameId = null;
                        App._likesCount = 0;
                        App._hasLikedThisSession = false;

                        // エディットキーはリセット（公開時に新規発行）
                        App.projectData.meta.editKey = '';

                        // リミックス元の公開情報をリセット（コメント・サムネ・ARCADE登録はOFF、リミックスOKはON）
                        App.projectData.meta.arcade = { comment: '', thumbnail: '' };
                        delete App.projectData.meta.arcadeOff;
                        App.projectData.meta.remixOK = true;

                        // UIロック解除と画面更新（リミックス後はまずPLAY画面を表示）
                        App.unlockCreatorMode();
                        App.switchScreen('play');

                        App.currentProjectName = name;
                        if (typeof Storage !== 'undefined') {
                            Storage.saveProject(name, App.projectData);
                            Storage.save('currentProject', App.projectData);
                        }
                        if (typeof AppProject !== 'undefined') AppProject._markAutosaveClean();

                        // 共有URL(?g= / #hash)が残っているとリロードで元の共有ゲームに戻ってしまうためクリア
                        if (window.location.search || window.location.hash) {
                            history.replaceState(null, '', window.location.pathname);
                        }

                        App.updateGameInfo();
                    }
                });
            });
        }

        const likeBtn = document.getElementById('result-like-btn');
        if (likeBtn) {
            likeBtn.addEventListener('click', async () => {
                const gameId = App._sharedGameId || App.projectData?.meta?.shareId;
                if (!gameId || likeBtn.classList.contains('liked') || App._hasLikedThisSession) return;

                likeBtn.classList.add('liked');
                likeBtn.disabled = true;
                App._hasLikedThisSession = true;
                const newCount = await Share.addLike(gameId);
                App._likesCount = newCount;
                App.updateLikesDisplay(newCount);
            });
        }
    },

};
