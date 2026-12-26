/**
 * PixelGameKit - ゲーム物理演算・衝突判定エンジン
 * GameEngine の衝突クエリ・タイルダメージ・エンティティ衝突処理を担当
 */

class GamePhysics {
    constructor(owner) {
        this.owner = owner; // GameEngine reference
    }

    // ========== タイル衝突クエリ ==========

    // 複数マス占有タイルの占有マーカーを左上の実タイルセルに解決
    resolveTileOrigin(tileX, tileY) {
        const stage = this.owner.stageData || App.projectData.stage;
        return TileFootprint.resolveOrigin(stage.layers.fg, tileX, tileY);
    }

    // 実タイルIDからテンプレートを取得（新形式:テンプレートID / 旧形式:スプライトID）
    getTemplateFromTileId(tileId) {
        const templates = App.projectData.templates || [];
        if (tileId >= 100) return templates[tileId - 100];
        return templates.find(t => {
            const idx = t?.sprites?.idle?.frames?.[0] ?? t?.sprites?.main?.frames?.[0];
            return idx === tileId;
        });
    }

    // 実タイルIDから占有サイズ（1辺のマス数）を取得
    getTileFootprintSize(tileId) {
        if (tileId < 100) return 1; // 旧形式（スプライトIDベース）は常に1マス
        const template = this.getTemplateFromTileId(tileId);
        const idleSpriteIdx = template?.sprites?.idle?.frames?.[0] ?? template?.sprites?.main?.frames?.[0];
        return App.projectData?.sprites?.[idleSpriteIdx]?.size === 2 ? 2 : 1;
    }

    getCollision(x, y) {
        const stage = this.owner.stageData || App.projectData.stage;
        const tileX = Math.floor(x);
        const tileY = Math.floor(y);

        if (tileX < 0 || tileX >= stage.width) return 1; // 左右は壁
        if (tileY < 0) return 1;                          // 上は壁
        if (tileY >= stage.height) return 0;              // 下は落下可能

        const { tileId, originX, originY } = this.resolveTileOrigin(tileX, tileY);

        if (this.owner.destroyedTiles && this.owner.destroyedTiles.has(`${originX},${originY}`)) {
            return 0;
        }

        if (tileId === undefined || tileId < 0) return 0;

        const template = this.getTemplateFromTileId(tileId);
        if (!template) return 0;
        if (template.type === 'material' && template.config?.gimmick === 'ladder') return 0;
        if (template.type === 'material' && template.config?.gimmick === 'door') return 1;
        if (template.type === 'material' && template.config?.collision !== false) return 1;
        return 0;
    }

    // アイテムがブロック（衝突判定あり）に遮られているか判定
    // 表示（隠す）・取得可否の両方で共有する遮蔽物判定
    isItemOccluded(item) {
        const tileX = Math.floor(item.x);
        const tileY = Math.floor(item.y);
        return this.getCollision(tileX, tileY) === 1;
    }

    // はしごタイル上にいるか判定
    isOnLadder(x, y, width, height) {
        if (!this.owner.ladderTiles || this.owner.ladderTiles.size === 0) return false;
        const centerX = Math.floor(x + width / 2);
        const topY    = Math.floor(y);
        const bottomY = Math.floor(y + height - 0.01);
        return this.owner.ladderTiles.has(`${centerX},${topY}`) ||
               this.owner.ladderTiles.has(`${centerX},${bottomY}`);
    }

    // はしごの最上部にいるか判定
    isAtLadderTop(x, y, width, height) {
        if (!this.owner.ladderTiles || this.owner.ladderTiles.size === 0) return false;
        const centerX = Math.floor(x + width / 2);
        const topY    = Math.floor(y);
        const bottomY = Math.floor(y + height - 0.01);
        return !this.owner.ladderTiles.has(`${centerX},${topY}`) &&
                this.owner.ladderTiles.has(`${centerX},${bottomY}`);
    }

    // ========== プロジェクタイル衝突クエリ ==========

    projectileHits(proj, target) {
        // spriteSize が明示された（＝ショット系）プロジェクタイルは
        // スプライトフットプリント内の中心に当たり判定を配置する。
        // item 等 spriteSize 未設定のオブジェクトは従来通り proj.x,y 左上基準で判定。
        let hitLeft = proj.x;
        let hitTop  = proj.y;
        if (proj.spriteSize) {
            hitLeft += (proj.spriteSize - proj.width)  / 2;
            hitTop  += (proj.spriteSize - proj.height) / 2;
        }
        return hitLeft < target.x + target.width  &&
               hitLeft + proj.width  > target.x   &&
               hitTop  < target.y + target.height &&
               hitTop  + proj.height > target.y;
    }

    // ========== エリアダメージ ==========

    // 画面上の全敵にダメージ（ボム用）
    damageAllEnemiesOnScreen(damage) {
        const viewWidth  = this.owner.canvas.width  / this.owner.TILE_SIZE;
        const viewHeight = this.owner.canvas.height / this.owner.TILE_SIZE;
        const left   = this.owner.camera.x;
        const right  = this.owner.camera.x + viewWidth;
        const top    = this.owner.camera.y;
        const bottom = this.owner.camera.y + viewHeight;

        this.owner.enemies.forEach(enemy => {
            if (enemy.isDying || enemy.frozen) return;
            const inView = enemy.x >= left && enemy.x < right &&
                           enemy.y >= top  && enemy.y < bottom;
            if (inView) {
                for (let i = 0; i < damage; i++) {
                    const fromRight = this.owner.player && this.owner.player.x > enemy.x;
                    enemy.takeDamage(fromRight);
                }
            }
        });
    }

    // ========== プレイヤー×エネミー衝突 ==========

    checkCollisions() {
        if (!this.owner.player || this.owner.player.isDead) return;

        this.owner.enemies.forEach(enemy => {
            if (enemy.isDying || enemy.frozen) return;

            if (this.owner.player.collidesWith(enemy)) {
                if (this.owner.player.starPower) {
                    const fromRight = this.owner.player.x > enemy.x;
                    enemy.takeDamage(fromRight);
                    enemy.lives = 0;
                    enemy.die(fromRight);
                    enemy.die(fromRight);
                    this.owner.player.playSE('enemyDefeat');
                    this.owner.addScore(100);
                    return;
                }

                if (this.owner.player.invincible && !this.owner.player.starPower) return;

                // 上から踏みつけ判定
                if (this.owner.player.vy > 0 &&
                    this.owner.player.y + this.owner.player.height < enemy.y + enemy.height * 0.5) {
                    const fromRight = this.owner.player.x > enemy.x;
                    enemy.takeDamage(fromRight);
                    // 敵の頭上にスナップしてめり込みを解消（バウンド上昇中の再接触による被弾を防ぐ）
                    this.owner.player.y = enemy.y - this.owner.player.height;
                    this.owner.player.vy = -0.25;
                    // バウンド上昇フレーム中は接触ダメージを無効化（ライフが残る敵でも安定して踏める）
                    this.owner.player.stompGraceTimer = 8;
                    this.owner.player.playSE('enemyDefeat');
                    if (enemy.lives <= 0) this.owner.addScore(100);
                } else if (!this.owner.player.invincible && this.owner.player.stompGraceTimer <= 0) {
                    const fromRight = enemy.x > this.owner.player.x;
                    this.owner.player.takeDamage(fromRight);
                }
            }
        });

        // 消滅した敵を削除
        this.owner.enemies = this.owner.enemies.filter(e => {
            if (e.template?.config?.isBoss && e.y > App.projectData.stage.height + 5) {
                if (this.owner.bossEnemy === e) {
                    const remainingBosses = this.owner.enemies.filter(other =>
                        other !== e && other.template?.config?.isBoss &&
                        !other.isDying && other.y <= App.projectData.stage.height + 5
                    );
                    this.owner.bossEnemy = null;
                    if (remainingBosses.length > 0) {
                        this.owner.bossSpawned = false;
                        this.owner.playBgm('stage');
                    } else {
                        const clearCondition = App.projectData.stage.clearCondition || 'none';
                        if (clearCondition !== 'survival' && !this.owner.bossDefeatPhase && !this.owner.isCleared) {
                            this.owner.triggerClear();
                        }
                    }
                }
                this.spawnDropItem(e);
                e.removed = true;
                return false;
            }
            if (e.isDying && e.deathTimer > 120) {
                this.spawnDropItem(e);
                e.removed = true;
                return false;
            }
            if (e.y > App.projectData.stage.height + 5) {
                if (e.isDying) this.spawnDropItem(e);
                e.removed = true;
                return false;
            }
            return true;
        });
    }

    // ========== ダメージタイル（トゲ）接触判定 ==========

    // プレイヤーがダメージタイルに触れていたら被弾させる
    // 上に乗る/横から触れる の両方で成立するよう、わずかな余白を付けて判定する
    checkDamageTiles() {
        const o = this.owner;
        if (!o.player || o.player.isDead) return;
        if (o.player.invincible || o.player.starPower) return;
        if (!o.damageTiles || o.damageTiles.size === 0) return;

        const margin = 0.1;
        const p = o.player;
        const px1 = Math.floor(p.x - margin);
        const py1 = Math.floor(p.y - margin);
        const px2 = Math.floor(p.x + (p.width  || 1) - 0.01 + margin);
        const py2 = Math.floor(p.y + (p.height || 1) - 0.01 + margin);

        for (let ty = py1; ty <= py2; ty++) {
            for (let tx = px1; tx <= px2; tx++) {
                const key = `${tx},${ty}`;
                if (!o.damageTiles.has(key)) continue;
                // 破壊済みタイルは無効
                if (o.destroyedTiles && o.destroyedTiles.has(key)) continue;
                // タイル矩形と余白付きで重なっているか最終確認
                if (p.x < tx + 1 + margin && p.x + (p.width || 1) > tx - margin &&
                    p.y < ty + 1 + margin && p.y + (p.height || 1) > ty - margin) {
                    const fromRight = (tx + 0.5) > (p.x + (p.width || 1) / 2);
                    p.takeDamage(fromRight);
                    return;
                }
            }
        }
    }

    // ========== 看板タイル接触判定 ==========

    // プレイヤーが看板タイルに触れたらメッセージを表示する
    // 同じ看板を離れるまで再発火しない
    checkSignTiles() {
        const o = this.owner;
        if (!o.player || o.player.isDead) return;
        if (o.easterMessageActive) return;
        if (!o.signTiles || o.signTiles.size === 0) return;

        const p = o.player;
        const px1 = Math.floor(p.x);
        const py1 = Math.floor(p.y);
        const px2 = Math.floor(p.x + (p.width  || 1) - 0.01);
        const py2 = Math.floor(p.y + (p.height || 1) - 0.01);

        let touchingKey = null;
        let touchingData = null;
        for (let ty = py1; ty <= py2 && !touchingKey; ty++) {
            for (let tx = px1; tx <= px2; tx++) {
                const key = `${tx},${ty}`;
                const data = o.signTiles.get(key);
                if (!data) continue;
                if (o.destroyedTiles && o.destroyedTiles.has(key)) continue;
                if (p.x < tx + 1 && p.x + (p.width || 1) > tx &&
                    p.y < ty + 1 && p.y + (p.height || 1) > ty) {
                    touchingKey = key;
                    touchingData = data;
                    break;
                }
            }
        }

        if (!touchingKey) {
            o.lastSignTileKey = null;
            return;
        }

        if (touchingKey === o.lastSignTileKey) return;

        o.lastSignTileKey = touchingKey;
        if (touchingData.message) {
            o.showEasterMessage(touchingData.message);
            if (p.playSE) p.playSE('keyItem');

            if (touchingData.once) {
                if (!o.destroyedTiles) o.destroyedTiles = new Set();
                const { originX, originY, size } = touchingData;
                for (let dy = 0; dy < size; dy++) {
                    for (let dx = 0; dx < size; dx++) {
                        const k = `${originX + dx},${originY + dy}`;
                        o.destroyedTiles.add(k);
                        o.signTiles.delete(k);
                    }
                }
            }
        }
    }

    // ========== ドロップアイテム生成 ==========

    // 敵がドロップするアイテムを出現させる
    spawnDropItem(enemy) {
        const dropItem = enemy.template?.config?.dropItem;
        if (dropItem === undefined || dropItem === null || dropItem === 'none') return;

        const templates = App.projectData.templates || [];
        const templateIdx = typeof dropItem === 'number' ? dropItem : -1;
        const itemTemplate = templates[templateIdx];
        if (!itemTemplate || itemTemplate.type !== 'item') return;

        const spriteIdx = itemTemplate.sprites?.idle?.frames?.[0] ??
                          itemTemplate.sprites?.main?.frames?.[0] ?? 0;
        const itemType = itemTemplate.config?.itemType || 'coin';
        const spawnX = enemy.deathX !== undefined ? enemy.deathX : enemy.x;
        const spawnY = enemy.deathY !== undefined ? enemy.deathY : enemy.y;
        const itemSize = App.projectData?.sprites?.[spriteIdx]?.size === 2 ? 2 : 1;

        this.owner.items.push({
            x: spawnX, y: spawnY,
            width: itemSize, height: itemSize,
            template: itemTemplate,
            templateIdx,
            spriteIdx,
            itemType,
            collected: false,
            isDropped: true,
            vy: -0.15
        });

        if (itemType === 'clear') this.owner.totalClearItems++;
    }

    // ========== ブロック破壊 ==========

    // タイルにダメージを与える（プレイヤー頭突き等から呼ばれる）
    damageTile(tileX, tileY) {
        const stage = App.projectData.stage;

        if (tileX < 0 || tileX >= stage.width || tileY < 0 || tileY >= stage.height) return;

        const { tileId, originX, originY } = this.resolveTileOrigin(tileX, tileY);
        if (tileId === undefined || tileId < 0) return;
        tileX = originX;
        tileY = originY;

        const template = this.getTemplateFromTileId(tileId);
        if (!template) return;

        const maxLife = template.config?.life;
        if (maxLife === undefined || maxLife === -1) return;

        const key = `${tileX},${tileY}`;
        let currentLife = this.owner.breakableTiles.get(key);
        if (currentLife === undefined) currentLife = maxLife;

        currentLife--;
        this.owner.breakableTiles.set(key, currentLife);
        this.owner.damagingTiles.set(key, 10); // ダメージ点滅（10フレーム）

        if (currentLife <= 0) this.destroyTile(tileX, tileY, tileId);
    }

    destroyTile(tileX, tileY, tileId) {
        const stage = App.projectData.stage;
        const size  = this.getTileFootprintSize(tileId);

        // 複数マス占有ブロックは占有セル全てを破壊済みにする
        TileFootprint.forEachCell(tileX, tileY, size, stage.width, stage.height, (tx, ty) => {
            this.owner.destroyedTiles.add(`${tx},${ty}`);
            this.owner.breakableTiles.delete(`${tx},${ty}`);
        });

        this.createTileParticles(tileX, tileY, tileId);

        if (this.owner.player) this.owner.player.playSE('blockBreak');
        this.owner.addScore(10);
        this.wakeEnemiesAt(tileX, tileY);
    }

    createTileParticles(tileX, tileY, tileId) {
        const templates = App.projectData.templates || [];
        const sprites   = App.projectData.sprites   || [];

        let spriteIdx;
        if (tileId >= 100) {
            const template = templates[tileId - 100];
            spriteIdx = template?.sprites?.idle?.frames?.[0] ?? template?.sprites?.main?.frames?.[0];
        } else {
            spriteIdx = tileId;
        }

        const sprite = sprites[spriteIdx];
        if (!sprite) return;

        const palette = App.nesPalette;

        // 4x4ピクセルごとにパーティクル化
        for (let py = 0; py < 16; py += 4) {
            for (let px = 0; px < 16; px += 4) {
                let color = null;
                for (let dy = 0; dy < 4 && !color; dy++) {
                    for (let dx = 0; dx < 4 && !color; dx++) {
                        const ci = sprite.data[py + dy]?.[px + dx];
                        if (ci !== undefined && ci >= 0) color = palette[ci];
                    }
                }
                if (color) {
                    this.owner.particles.push({
                        x:     tileX + px / 16 + 0.125,
                        y:     tileY + py / 16 + 0.125,
                        vx:    (Math.random() - 0.5) * 0.15,
                        vy:    -Math.random() * 0.2 - 0.1,
                        color,
                        size:  4,
                        life:  60 + Math.random() * 30
                    });
                }
            }
        }
    }

    // ========== ブロック周辺エンティティ ==========

    // 指定位置の休眠敵を起こす（ブロック破壊時に呼ばれる）
    wakeEnemiesAt(tileX, tileY) {
        this.owner.enemies.forEach(e => {
            if (e.frozen && Math.floor(e.x) === tileX && Math.floor(e.y) === tileY) {
                e.frozen = false;
            }
        });
    }

    // ========== とびらインタラクション ==========

    checkDoorInteraction() {
        const o = this.owner;
        if (!o.player || o.player.isDead) return;
        if (!o.player.hasKey) return;
        if (!o.doorTiles || o.doorTiles.size === 0) return;
        if (o.doorAnimating) return;

        const margin = 0.15;
        const px1 = Math.floor(o.player.x - margin);
        const py1 = Math.floor(o.player.y - margin);
        const px2 = Math.floor(o.player.x + o.player.width  - 0.01 + margin);
        const py2 = Math.floor(o.player.y + o.player.height - 0.01 + margin);

        const checkTiles = new Set();
        for (let ty = py1; ty <= py2; ty++)
            for (let tx = px1; tx <= px2; tx++)
                checkTiles.add(`${tx},${ty}`);

        let doorOpened = false;
        for (const key of checkTiles) {
            if (o.doorTiles.has(key)) {
                const [dx, dy] = key.split(',').map(Number);
                const doorInfo = o.doorTiles.get(key);
                o.doorTiles.delete(key);

                o.doorFlashTiles.push({
                    x: dx, y: dy,
                    tileKey:   key,
                    phase:     'wait',
                    waitTimer: 60,
                    flashTimer: 20,
                    spriteData: doorInfo.spriteData
                });
                doorOpened = true;
            }
        }

        if (doorOpened) {
            o.player.hasKey = false;
            o.player.playSE('doorUnlock');
            o.doorAnimating = true;
        }
    }
}
