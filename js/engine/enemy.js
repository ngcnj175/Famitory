/**
 * PixelGameKit - 敵（動きの種類拡張版）
 */

class Enemy {
    constructor(tileX, tileY, template = null, behavior = 'idle', templateIdx = undefined) {
        this.x = tileX;
        this.y = tileY;
        this.originX = tileX; // 元の位置（追いかけて戻る用）
        this.originY = tileY;
        this.vx = 0;
        this.vy = 0;

        // 当たり判定サイズ（スプライト描画サイズと一致させる）
        // 32x32スプライトは2.0x2.0、16x16は1.0x1.0
        const idleSpriteIdx = template?.sprites?.idle?.frames?.[0];
        const sprite = App.projectData?.sprites?.[idleSpriteIdx];
        const spriteSize = sprite?.size || 1;
        this.width = spriteSize === 2 ? 2.0 : 1.0;
        this.height = spriteSize === 2 ? 2.0 : 1.0;

        this.behavior = behavior;
        this.facingRight = false; // 敵はデフォルトで左向き（プレイヤーと向き合う）
        this.onGround = false;
        this.onLadder = false;

        this.template = template;
        this.templateIdx = templateIdx;
        this.animFrame = 0;
        this.animTimer = 0;

        // 物理パラメータ（config値を反映）
        const speedConfig = template?.config?.speed ?? 5;
        const jumpConfig = template?.config?.jumpPower ?? 8;
        // 公式: vy = -0.16 - (c/20)*0.24 で重力 0.013 と連動
        this.moveSpeed = 0.03 + (speedConfig / 10) * 0.05; // 敵は少し遅め
        this.jumpPower = -(0.16 + (jumpConfig / 20) * 0.24); // 1=-0.172, 8=-0.256, 20=-0.4
        this.gravity = 0.013;
        this.maxFallSpeed = 0.32;

        this.lives = template?.config?.life || 1;
        this.isDying = false;
        this.deathTimer = 0;
        this.damageFlashTimer = 0; // ダメージ時の白点滅

        // デッドアニメ（deathスプライト登録時に死亡演出を差し替え）
        this.deathAnimActive = false;
        this.deathAnimFrame = 0;
        this.deathAnimTimer = 0;
        this.deathAnimFinished = false;
        this.deathAnimPostTimer = 0;

        // 空中モード
        this.isAerial = template?.config?.isAerial || false;

        // はりつき状態
        this.clingFace = 'floor';  // 'floor' | 'ceiling' | 'wallL' | 'wallR'
        this.clingDir = -1;        // 床/天井: +1=右, -1=左 / 壁: +1=下, -1=上
        this.clingAngle = 0;       // 描画回転角（ラジアン）: 0=床, π/2=右壁, π=天井, -π/2=左壁
        this.clingLanding = true;  // 着地待ちフェーズ

        // 状態
        this.state = 'idle';
        this.isAttacking = false;
        this.attackTimer = 0;

        // 追いかけ状態
        this.isChasing = false;
        this.detectionRange = 6; // 検知距離（6タイル）
        this.chasePauseTimer = 0; // 追いかけ中の休憩タイマー
        this.chasePaused = false; // 休憩中フラグ

        // 空中上下移動用
        this.floatDirection = 1; // 1=下, -1=上
        this.diveTimer = 0;
        this.isDiving = false;
        this.isReturning = false;

        // とっしん用状態
        this.rushPhase = 'idle'; // 'idle', 'back', 'rush', 'return'
        this.rushStartX = tileX;

        // ジグザグ用状態
        this.zigzagDir = -1; // 初期は左向き（facingRightと一致）
        this.zigzagPhase = 'forward'; // 'forward' | 'backward'
        this.zigzagPhaseStartX = tileX;
        this.zigzagTime = 0; // 空中ジグザグのサイン波タイマー

        // SHOT設定
        this.shotMaxRange = (template?.config?.shotMaxRange || 0) * 2;
        this.shotCooldown = 0;
        // 連射設定: shotRate 1（200フレーム）～5（60フレーム）
        const shotRateConfig = template?.config?.shotRate ?? 3;
        this.shotInterval = Math.round(200 - (shotRateConfig - 1) * 35); // 1=200, 3=130, 5=60

        // はしご上配置モード
        this.isLadderEnemy  = false;
        this.ladderBounds   = null;
        this._ladderInitDone = false;
        this.ladderDir        = 1;    // 縦往復方向: 1=下, -1=上
        this.ladderClingPhase = 'up'; // はりつきフェーズ
        this._clingTX = null;         // はりつき: 目標タイルX
        this._clingTY = null;         // はりつき: 目標タイルY
        this._ladderBvx = null;       // ジグザグ: X速度
        this._ladderBvy = null;       // ジグザグ: Y速度
    }

    update(engine) {
        if (this.frozen) {
            return false;
        }

        if (this.isDying) {
            // デッドアニメによる死亡演出
            if (this.deathAnimActive) {
                this._updateDeathAnim();
                return this.deathTimer > 120;
            }
            // 死亡点滅フェーズ
            if (this.deathFlashPhase) {
                if (this.damageFlashTimer > 0) {
                    this.damageFlashTimer--;
                    return false; // まだ点滅中
                }
                // 点滅終了→落下開始
                this.deathFlashPhase = false;
                this.vy = -0.24; // gravity 0.013 で arc 高さ約 2.2 タイル
                this.vx = this.deathFromRight ? -0.1 : 0.1;
                this.onGround = false;
            }
            // 落下演出
            this.vy += this.gravity;
            this.y += this.vy;
            this.deathTimer++;
            return this.deathTimer > 120;
        }

        if (this.shotCooldown > 0) {
            this.shotCooldown--;
        }

        if (this.isAttacking) {
            this.attackTimer--;
            if (this.attackTimer <= 0) {
                this.isAttacking = false;
            }
        }

        // ダメージ点滅タイマー
        if (this.damageFlashTimer > 0) {
            this.damageFlashTimer--;
        }

        // はしご上配置を初回フレームで検出（空中チェックON時はスキップ）
        if (!this._ladderInitDone) {
            this._ladderInitDone = true;
            if (!this.isAerial) this._initLadderBounds(engine);
        }

        // 空中か地上かで分岐（はしご上配置は専用モード）
        if (this.isLadderEnemy) {
            this.updateLadder(engine);
        } else if (this.isAerial) {
            this.updateAerial(engine);
        } else if (this.behavior === 'clinging') {
            this.updateClinging(engine);
        } else {
            this.updateGround(engine);
        }

        // SHOT攻撃
        if (this.shotMaxRange > 0 && this.shotCooldown <= 0) {
            this.shoot(engine);
        }

        // 状態更新
        this.updateState();

        // アニメーション
        const spriteSlot = this.getSpriteSlot();
        const frames = this.template?.sprites?.[spriteSlot]?.frames || [];

        // 近接攻撃中はテンプレートの speed に従って1回再生＋最終フレーム維持
        if (spriteSlot === 'attack' && this.template?.config?.shotType === 'melee' && frames.length > 0) {
            this.animTimer++;
            const meleeSpeed = this.template?.sprites?.[spriteSlot]?.speed ?? 4;
            const interval = Math.max(1, Math.floor(60 / meleeSpeed));
            this.animFrame = Math.min(Math.floor(this.animTimer / interval), frames.length - 1);
            return false;
        }

        this.animTimer++;
        const speed = this.template?.sprites?.[spriteSlot]?.speed ?? 4;
        const interval = Math.floor(60 / speed);
        if (this.animTimer >= interval) {
            this.animTimer = 0;
            if (frames.length > 0) {
                this.animFrame = (this.animFrame + 1) % frames.length;
            }
        }

        return false;
    }

    // ========== 地上モード ==========
    updateGround(engine) {
        switch (this.behavior) {
            case 'idle':
                this.vx = 0;
                this.facingRight = engine.player.x > this.x;
                break;
            case 'patrol':
                this.patrol(engine);
                break;
            case 'jump':
                // その場ジャンプ
                this.vx = 0;
                this.facingRight = engine.player.x > this.x;
                if (this.onGround && Math.random() < 0.02) {
                    this.vy = this.jumpPower;
                    this.onGround = false;
                }
                break;
            case 'jumpPatrol':
                // ジャンプで移動（歩かない、4タイル範囲）
                const jpMaxRange = 4;
                const jpDistX = this.x - this.originX;

                // 範囲制限
                if (this.facingRight && jpDistX >= jpMaxRange) {
                    this.facingRight = false;
                } else if (!this.facingRight && jpDistX <= -jpMaxRange) {
                    this.facingRight = true;
                }

                // ジャンプ中のみ移動、接地時は静止
                if (this.onGround) {
                    this.vx = 0;
                    if (Math.random() < 0.02) {
                        this.vy = this.jumpPower;
                        this.vx = this.facingRight ? this.moveSpeed * 2 : -this.moveSpeed * 2;
                        this.onGround = false;
                    }
                }
                break;
            case 'chase':
                // 追いかけてくる（定期的にジャンプ）
                this.chaseWithReturn(engine);
                if (this.isChasing && !this.chasePaused && this.onGround && Math.random() < 0.02) {
                    this.vy = this.jumpPower;
                    this.onGround = false;
                }
                break;
            case 'rush':
                // とっしん（地上）
                this.rushGround(engine);
                break;
            case 'zigzag':
                this.zigzagGround(engine);
                break;
            default:
                this.vx = 0;
        }

        // はしご判定
        this.onLadder = engine.isOnLadder(this.x, this.y, this.width, this.height);

        // 重力（はしご上では無効）
        if (!this.onLadder) {
            this.vy += this.gravity;
            if (this.vy > this.maxFallSpeed) {
                this.vy = this.maxFallSpeed;
            }
        } else {
            this.vy = 0; // はしご上では縦方向の速度をリセット
        }

        this.x += this.vx;
        this.handleHorizontalCollision(engine);
        this.y += this.vy;
        this.handleVerticalCollision(engine);

        // ギミックブロックに乗っている場合、ブロックと一緒に移動
        if (this.ridingGimmickBlock) {
            this.x += this.ridingGimmickBlock.vx;
            this.y = this.ridingGimmickBlock.y - this.height;
        }
    }

    // ========== 空中モード ==========
    updateAerial(engine) {
        switch (this.behavior) {
            case 'idle':
                // 空中で動かない
                this.vx = 0;
                this.vy = 0;
                this.facingRight = engine.player.x > this.x;
                break;
            case 'patrol':
                // 空中で左右移動
                this.patrol(engine);
                this.vy = 0; // 重力なし
                break;
            case 'jump':
                // 空中で上下移動（8タイル範囲制限、床/天井の衝突）
                this.vx = 0;
                this.facingRight = engine.player.x > this.x;
                const vertMaxRange = 8;
                const distY = this.y - this.originY;

                if (this.floatDirection > 0 && distY >= vertMaxRange) {
                    this.floatDirection = -1;
                } else if (this.floatDirection < 0 && distY <= -vertMaxRange) {
                    this.floatDirection = 1;
                }

                // 床/天井判定
                const checkYJump = this.floatDirection > 0
                    ? Math.floor(this.y + this.height + 0.1)
                    : Math.floor(this.y - 0.1);
                if (this.checkTileCollision(engine, Math.floor(this.x + this.width / 2), checkYJump) === 1) {
                    this.floatDirection *= -1;
                }

                this.vy = this.floatDirection * this.moveSpeed;
                break;
            case 'jumpPatrol':
                // 空中で左右移動（4タイル） + 定期落下（6タイル、4倍速） + 元に戻る（通常速度）
                const horzMaxRange = 4;
                const diveMaxRange = 6;
                const normalSpeed = this.moveSpeed;
                const diveSpeed = this.moveSpeed * 4;

                if (!this.isDiving && !this.isReturning) {
                    // 通常時は左右移動
                    const distX = this.x - this.originX;
                    if (this.facingRight && distX >= horzMaxRange) {
                        this.facingRight = false;
                    } else if (!this.facingRight && distX <= -horzMaxRange) {
                        this.facingRight = true;
                    }

                    // 壁判定
                    const checkXJP = this.facingRight ? Math.floor(this.x + this.width + 0.1) : Math.floor(this.x - 0.1);
                    if (this.checkTileCollision(engine, checkXJP, Math.floor(this.y + this.height / 2)) === 1) {
                        this.facingRight = !this.facingRight;
                    }

                    this.vx = this.facingRight ? normalSpeed : -normalSpeed;
                    this.vy = 0;
                    this.diveTimer++;

                    // 2秒ごとに落下開始
                    if (this.diveTimer >= 120) {
                        this.isDiving = true;
                        this.diveTimer = 0;
                    }
                } else if (this.isDiving) {
                    // 落下フェーズ（6タイルまで or 床、4倍速）
                    this.vx = 0;
                    const diveDistY = this.y - this.originY;
                    const floorCheck = Math.floor(this.y + this.height + 0.1);
                    if (diveDistY < diveMaxRange && this.checkTileCollision(engine, Math.floor(this.x + this.width / 2), floorCheck) !== 1) {
                        this.vy = diveSpeed;
                    } else {
                        this.isDiving = false;
                        this.isReturning = true;
                    }
                } else if (this.isReturning) {
                    // 元に戻るフェーズ（通常速度）
                    this.vx = 0;
                    const dyReturn = this.originY - this.y;
                    if (Math.abs(dyReturn) > 0.2) {
                        this.vy = dyReturn > 0 ? normalSpeed : -normalSpeed;
                    } else {
                        this.y = this.originY;
                        this.vy = 0;
                        this.isReturning = false;
                    }
                }
                break;
            case 'chase':
                // 空中で追いかける
                this.aerialChaseWithReturn(engine);
                break;
            case 'rush':
                // とっしん（空中）
                this.rushAerial(engine);
                break;
            case 'zigzag':
                this.zigzagAerial(engine);
                break;
            default:
                this.vx = 0;
                this.vy = 0;
        }

        // 空中モードは重力なし、移動のみ
        this.x += this.vx;
        this.y += this.vy;
    }

    // ========== はりつきモード ==========
    // clingAngle: 0=床, π/2=右壁(右90度CW), π=天井, -π/2=左壁
    // facingRight の対応:
    //   floor/wallL → clingDir > 0  /  ceiling/wallR → clingDir < 0
    updateClinging(engine) {
        const spd = this.moveSpeed;

        // 初期着地フェーズ：重力落下して床に着くまで待つ
        if (this.clingLanding) {
            this.vx = 0;
            this.vy += this.gravity;
            if (this.vy > this.maxFallSpeed) this.vy = this.maxFallSpeed;
            this.x += this.vx;
            this.y += this.vy;
            const shrink = this.width * 0.05;
            const botY = Math.floor(this.y + this.height);
            for (let tx = Math.floor(this.x + shrink); tx <= Math.floor(this.x + this.width - shrink); tx++) {
                if (this.vy >= 0 && this.checkTileCollision(engine, tx, botY) === 1) {
                    this.y = botY - this.height;
                    this.vy = 0;
                    this.onGround = true;
                    this.clingLanding = false;
                    this.clingFace = 'floor';
                    this.clingAngle = 0;
                    this.clingDir = this.facingRight ? 1 : -1;
                    break;
                }
            }
            return;
        }

        this.vx = 0;
        this.vy = 0;

        switch (this.clingFace) {
            case 'floor': {
                this.onGround = true;
                this.clingAngle = 0;
                this.facingRight = this.clingDir > 0;

                // 内コーナー：前方に壁 → 壁へ移行
                const wallX = this.clingDir > 0
                    ? Math.floor(this.x + this.width + 0.01)
                    : Math.floor(this.x - 0.01);
                if (this.checkTileCollision(engine, wallX, Math.floor(this.y + this.height * 0.5)) === 1) {
                    if (this.clingDir > 0) {
                        this.x = wallX - this.width;
                        this.clingFace = 'wallR';
                        this.clingAngle = -Math.PI / 2;
                    } else {
                        this.x = wallX + 1;
                        this.clingFace = 'wallL';
                        this.clingAngle = Math.PI / 2;
                    }
                    this.clingDir = -1;
                    return;
                }

                // 外コーナー：足元が空 → 外壁へ移行
                const outerX = this.clingDir > 0
                    ? Math.floor(this.x + this.width)
                    : Math.floor(this.x - 0.01);
                if (this.checkTileCollision(engine, outerX, Math.floor(this.y + this.height + 0.1)) === 0) {
                    if (this.clingDir > 0) {
                        this.x = outerX;
                        this.clingFace = 'wallL';
                        this.clingAngle = Math.PI / 2;
                    } else {
                        this.x = outerX + 1 - this.width;
                        this.clingFace = 'wallR';
                        this.clingAngle = -Math.PI / 2;
                    }
                    this.clingDir = 1;
                    return;
                }

                this.vx = this.clingDir * spd;
                break;
            }

            case 'ceiling': {
                this.onGround = false;
                this.clingAngle = Math.PI;
                this.facingRight = this.clingDir < 0;      // 180°回転後、left=右向きに見える

                // 前方に障害物 → 右90度転換（壁を下向きに移行）
                const wallX = this.clingDir > 0
                    ? Math.floor(this.x + this.width + 0.01)
                    : Math.floor(this.x - 0.01);
                if (this.checkTileCollision(engine, wallX, Math.floor(this.y + this.height * 0.5)) === 1) {
                    if (this.clingDir > 0) {
                        this.x = wallX - this.width;
                        this.clingFace = 'wallR';
                        this.clingAngle = -Math.PI / 2;
                    } else {
                        this.x = wallX + 1;
                        this.clingFace = 'wallL';
                        this.clingAngle = Math.PI / 2;
                    }
                    this.clingDir = 1;
                    return;
                }

                // 外コーナー：前方の頭上が空 → 外壁を上向きに移行
                const outerX = this.clingDir > 0
                    ? Math.floor(this.x + this.width)
                    : Math.floor(this.x - 0.01);
                if (this.checkTileCollision(engine, outerX, Math.floor(this.y + 0.1) - 1) === 0) {
                    if (this.clingDir > 0) {
                        // 右移動 → 最後の天井タイル右端の外面を上向きに（wallL）
                        this.x = outerX;
                        this.clingFace = 'wallL';
                        this.clingAngle = Math.PI / 2;
                    } else {
                        // 左移動 → 最後の天井タイル左端の外面を上向きに（wallR）
                        this.x = outerX + 1 - this.width;
                        this.clingFace = 'wallR';
                        this.clingAngle = -Math.PI / 2;
                    }
                    this.clingDir = -1;
                    return;
                }

                this.vx = this.clingDir * spd;
                break;
            }

            case 'wallL': {
                this.onGround = false;
                this.clingAngle = Math.PI / 2;
                this.facingRight = this.clingDir > 0;

                // 内コーナー：前方に床/天井 → 移行
                const frontY = this.clingDir > 0
                    ? Math.floor(this.y + this.height + 0.01)
                    : Math.floor(this.y - 0.01);
                if (this.checkTileCollision(engine, Math.floor(this.x + this.width * 0.5), frontY) === 1) {
                    if (this.clingDir > 0) {
                        this.y = frontY - this.height;
                        this.clingFace = 'floor';
                        this.clingAngle = 0;
                    } else {
                        this.y = frontY + 1;
                        this.clingFace = 'ceiling';
                        this.clingAngle = Math.PI;
                    }
                    this.clingDir = 1;
                    return;
                }

                // 外コーナー：壁が終わる → 床/天井に移行
                const wallCol = Math.floor(this.x - 0.01);
                if (this.checkTileCollision(engine, wallCol, frontY) === 0) {
                    if (this.clingDir > 0) {
                        // 下向き → 天井へ
                        this.y = frontY;
                        this.clingFace = 'ceiling';
                        this.clingAngle = Math.PI;
                        this.clingDir = -1;
                    } else {
                        // 上向き → 床へ
                        this.y = frontY + 1 - this.height;
                        this.clingFace = 'floor';
                        this.clingAngle = 0;
                        this.clingDir = -1;
                    }
                    return;
                }

                this.vy = this.clingDir * spd;
                break;
            }

            case 'wallR': {
                this.onGround = false;
                this.clingAngle = -Math.PI / 2;
                this.facingRight = this.clingDir < 0;

                // 内コーナー：前方に床/天井 → 移行
                const frontY = this.clingDir > 0
                    ? Math.floor(this.y + this.height + 0.01)
                    : Math.floor(this.y - 0.01);
                if (this.checkTileCollision(engine, Math.floor(this.x + this.width * 0.5), frontY) === 1) {
                    if (this.clingDir > 0) {
                        this.y = frontY - this.height;
                        this.clingFace = 'floor';
                        this.clingAngle = 0;
                    } else {
                        this.y = frontY + 1;
                        this.clingFace = 'ceiling';
                        this.clingAngle = Math.PI;
                    }
                    this.clingDir = -1;
                    return;
                }

                // 外コーナー：壁が終わる → 床/天井に移行
                const wallRCol = Math.floor(this.x + this.width + 0.01);
                if (this.checkTileCollision(engine, wallRCol, frontY) === 0) {
                    if (this.clingDir > 0) {
                        // 下向き → 天井へ
                        this.y = frontY;
                        this.clingFace = 'ceiling';
                        this.clingAngle = Math.PI;
                        this.clingDir = 1;
                    } else {
                        // 上向き → 床へ
                        this.y = frontY + 1 - this.height;
                        this.clingFace = 'floor';
                        this.clingAngle = 0;
                        this.clingDir = 1;
                    }
                    return;
                }

                this.vy = this.clingDir * spd;
                break;
            }
        }

        this.x += this.vx;
        this.y += this.vy;
    }

    // ========== はしご上配置専用モード ==========

    _initLadderBounds(engine) {
        if (!engine.ladderTiles || engine.ladderTiles.size === 0) return;
        const centerX = Math.floor(this.x + this.width / 2);
        const topY    = Math.floor(this.y);
        const botY    = Math.floor(this.y + this.height - 0.01);
        const startY  = engine.ladderTiles.has(`${centerX},${topY}`) ? topY
                      : engine.ladderTiles.has(`${centerX},${botY}`) ? botY : null;
        if (startY === null) return;

        // BFS で連続はしごタイルの矩形を求める
        const visited = new Set([`${centerX},${startY}`]);
        const queue   = [[centerX, startY]];
        let minX = centerX, maxX = centerX, minY = startY, maxY = startY;
        while (queue.length) {
            const [cx, cy] = queue.shift();
            for (const [dx, dy] of [[-1,0],[1,0],[0,-1],[0,1]]) {
                const nx = cx + dx, ny = cy + dy, key = `${nx},${ny}`;
                if (!visited.has(key) && engine.ladderTiles.has(key)) {
                    visited.add(key); queue.push([nx, ny]);
                    if (nx < minX) minX = nx; if (nx > maxX) maxX = nx;
                    if (ny < minY) minY = ny; if (ny > maxY) maxY = ny;
                }
            }
        }
        this.isLadderEnemy = true;
        this.ladderBounds  = { minX, maxX, minY, maxY };
    }

    // はしご上移動の共通処理: 行動に応じた vx/vy 計算 → 移動 → 範囲クランプ
    updateLadder(engine) {
        const { minX, maxX, minY, maxY } = this.ladderBounds;
        const wMinY = minY;
        const wMaxY = maxY + 1 - this.height;
        const wMinX = minX;
        const wMaxX = Math.max(wMinX, maxX + 1 - this.width);

        this.vx = 0; this.vy = 0;
        this.onLadder = true; this.onGround = false;

        switch (this.behavior) {
            case 'idle':
                break;
            case 'patrol':
                // うろうろ: はしごタイルを境界として左右往復
                this._ladderPatrolH(engine);
                break;
            case 'zigzag':
                // ジグザグ: ピンボール型反射移動
                this._ladderZigzag(wMinX, wMaxX, wMinY, wMaxY, engine);
                break;
            case 'jumpPatrol':
                // うろぴょん: 左右移動 + 定期的に縦ダイブ
                this._ladderJumpPatrol(engine, wMinY, wMaxY);
                break;
            case 'chase':
                // 追いかける: 空中と同じ2D追跡（はしご範囲内にクランプ）
                this.aerialChaseWithReturn(engine);
                break;
            case 'rush':
                // とっしん: 空中と同じ突進
                this.rushAerial(engine);
                break;
            case 'clinging':
                // はりつき: はしご縁内側を周回
                this._ladderCling(engine);
                break;
            default:
                this._ladderPatrolV(wMinY, wMaxY);
        }

        // はしご上は移動速度を50%に減速
        this.vx *= 0.5;
        this.vy *= 0.5;
        this.x += this.vx; this.y += this.vy;
        // はしご範囲内にクランプ（壁や当たり判定より優先）
        this.x = Math.max(wMinX, Math.min(wMaxX, this.x));
        this.y = Math.max(wMinY, Math.min(wMaxY, this.y));
    }

    // うろうろ: 進行先タイルがはしごでない場合に反転する左右往復
    _ladderPatrolH(engine) {
        const maxRange = 8;
        const distFromOrigin = this.x - this.originX;
        if (this.facingRight && distFromOrigin >= maxRange)       this.facingRight = false;
        else if (!this.facingRight && distFromOrigin <= -maxRange) this.facingRight = true;

        // 進行先タイルを確認: はしごでない or 通常の壁なら反転
        const checkX = this.facingRight
            ? Math.floor(this.x + this.width + 0.1)
            : Math.floor(this.x - 0.1);
        const midY = Math.floor(this.y + this.height / 2);
        const aheadIsLadder = engine.ladderTiles ? engine.ladderTiles.has(`${checkX},${midY}`) : false;
        const aheadIsWall   = engine.getCollision(checkX, midY) === 1;
        if (!aheadIsLadder || aheadIsWall) this.facingRight = !this.facingRight;

        this.vx = this.facingRight ? this.moveSpeed : -this.moveSpeed;
        this.vy = 0;
    }

    // デフォルト: 縦往復（上端・下端で折り返し）
    _ladderPatrolV(minY, maxY) {
        if (this.y <= minY)      this.ladderDir = 1;
        else if (this.y >= maxY) this.ladderDir = -1;
        this.vy = this.ladderDir * this.moveSpeed;
    }

    // はりつき: タイル中心到着ごとに左手法則で次の方向を決定（左→前→右→後ろ）
    _ladderCling(engine) {
        const spd = this.moveSpeed;
        this.vx = 0; this.vy = 0;

        if (this._clingTX === null) {
            this._clingTX = Math.floor(this.x + this.width / 2);
            this._clingTY = Math.floor(this.y + this.height / 2);
        }

        const goalX = this._clingTX + 0.5 - this.width / 2;
        const goalY = this._clingTY + 0.5 - this.height / 2;

        if (Math.abs(this.x - goalX) < spd * 1.5 && Math.abs(this.y - goalY) < spd * 1.5) {
            this.x = goalX;
            this.y = goalY;

            const order = ['up', 'right', 'down', 'left'];
            const dirs  = { up: [0,-1], right: [1,0], down: [0,1], left: [-1,0] };
            const ci    = order.indexOf(this.ladderClingPhase);

            const canGo = (dir) => {
                const [ox, oy] = dirs[dir];
                const nx = this._clingTX + ox;
                const ny = this._clingTY + oy;
                return engine.ladderTiles && engine.ladderTiles.has(`${nx},${ny}`)
                    && engine.getCollision(nx, ny) !== 1;
            };

            if      (canGo(order[(ci + 3) % 4])) this.ladderClingPhase = order[(ci + 3) % 4];
            else if (canGo(this.ladderClingPhase)) {}
            else if (canGo(order[(ci + 1) % 4])) this.ladderClingPhase = order[(ci + 1) % 4];
            else if (canGo(order[(ci + 2) % 4])) this.ladderClingPhase = order[(ci + 2) % 4];
            else return;

            const [ox, oy] = dirs[this.ladderClingPhase];
            this._clingTX += ox;
            this._clingTY += oy;
        }

        switch (this.ladderClingPhase) {
            case 'up':    this.vy = -spd; this.facingRight = false; break;
            case 'right': this.vx =  spd; this.facingRight = true;  break;
            case 'down':  this.vy =  spd; this.facingRight = true;  break;
            case 'left':  this.vx = -spd; this.facingRight = false; break;
        }
    }

    // ジグザグ: ピンボール型（はしご境界・固体ブロックで反射する直線移動）
    _ladderZigzag(wMinX, wMaxX, wMinY, wMaxY, engine) {
        const spd = this.moveSpeed * 1.5;

        // 初回のみ速度を初期化（斜め45度で発射）
        if (this._ladderBvx === null) {
            this._ladderBvx =  spd * Math.SQRT1_2;
            this._ladderBvy = -spd * Math.SQRT1_2;
        }

        // X方向: はしご境界を超えるなら反射、次タイルが固体ブロックでも反射
        const nextX = this.x + this._ladderBvx;
        if (nextX < wMinX || nextX > wMaxX) {
            this._ladderBvx = -this._ladderBvx;
        } else {
            const cx = this._ladderBvx > 0
                ? Math.floor(nextX + this.width - 0.01)
                : Math.floor(nextX);
            if (engine.getCollision(cx, Math.floor(this.y + this.height / 2)) === 1) {
                this._ladderBvx = -this._ladderBvx;
            }
        }

        // Y方向: はしご境界を超えるなら反射、次タイルが固体ブロックでも反射
        const nextY = this.y + this._ladderBvy;
        if (nextY < wMinY || nextY > wMaxY) {
            this._ladderBvy = -this._ladderBvy;
        } else {
            const cy = this._ladderBvy > 0
                ? Math.floor(nextY + this.height)
                : Math.floor(nextY);
            if (engine.getCollision(Math.floor(this.x + this.width / 2), cy) === 1) {
                this._ladderBvy = -this._ladderBvy;
            }
        }

        this.vx = this._ladderBvx;
        this.vy = this._ladderBvy;
        this.facingRight = this.vx >= 0;
    }

    // うろぴょん: 左右移動 + 定期的に縦ダイブして元の高さへ戻る
    _ladderJumpPatrol(engine, minY, maxY) {
        const normalSpeed = this.moveSpeed;
        const diveSpeed   = this.moveSpeed * 4;

        if (!this.isDiving && !this.isReturning) {
            // 左右移動（4タイル範囲・壁判定あり）
            const distX = this.x - this.originX;
            if (this.facingRight && distX >= 4)       this.facingRight = false;
            else if (!this.facingRight && distX <= -4) this.facingRight = true;
            const checkX = this.facingRight ? Math.floor(this.x + this.width + 0.1) : Math.floor(this.x - 0.1);
            if (this.checkTileCollision(engine, checkX, Math.floor(this.y + this.height / 2)) === 1) {
                this.facingRight = !this.facingRight;
            }
            this.vx = this.facingRight ? normalSpeed : -normalSpeed;
            this.vy = 0;
            this.diveTimer++;
            if (this.diveTimer >= 120) { this.isDiving = true; this.diveTimer = 0; }
        } else if (this.isDiving) {
            // 下方向へ高速移動（4タイルまたははしご下端で折り返し）
            this.vx = 0;
            if (this.y - this.originY < 4 && this.y < maxY) {
                this.vy = diveSpeed;
            } else {
                this.isDiving = false; this.isReturning = true;
            }
        } else {
            // 元の高さへ戻る
            this.vx = 0;
            const dy = this.originY - this.y;
            if (Math.abs(dy) > 0.2) {
                this.vy = dy > 0 ? normalSpeed : -normalSpeed;
            } else {
                this.y = this.originY; this.vy = 0; this.isReturning = false;
            }
        }
    }

    patrol(engine) {
        const maxRange = 8; // 移動範囲制限（タイル）

        // 範囲チェック（originから8タイル以上離れたら折り返す）
        const distFromOrigin = this.x - this.originX;
        if (this.facingRight && distFromOrigin >= maxRange) {
            this.facingRight = false;
        } else if (!this.facingRight && distFromOrigin <= -maxRange) {
            this.facingRight = true;
        }

        const checkX = this.facingRight ? Math.floor(this.x + this.width + 0.1) : Math.floor(this.x - 0.1);
        const footY = Math.floor(this.y + this.height + 0.1);

        // 空中モードでない場合のみ崖判定
        if (!this.isAerial && this.onGround) {
            if (this.checkTileCollision(engine, checkX, footY) === 0) {
                this.facingRight = !this.facingRight;
            }
        }

        // 壁判定
        const wallY = Math.floor(this.y + this.height / 2);
        if (this.checkTileCollision(engine, checkX, wallY) === 1) {
            this.facingRight = !this.facingRight;
        }

        this.vx = this.facingRight ? this.moveSpeed : -this.moveSpeed;
    }

    chaseWithReturn(engine) {
        if (!engine.player) {
            this.returnToOrigin();
            return;
        }

        const dx = engine.player.x - this.x;
        const dy = engine.player.y - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < this.detectionRange) {
            // プレイヤー発見
            this.isChasing = true;

            // 休憩タイマー管理（約2秒追跡 → 約1秒停止を繰り返す）
            this.chasePauseTimer++;
            if (this.chasePaused) {
                // 休憩中（約60フレーム = 1秒）
                this.vx = 0;
                if (this.chasePauseTimer >= 60) {
                    this.chasePaused = false;
                    this.chasePauseTimer = 0;
                }
                return;
            } else {
                // 追跡中（約120フレーム = 2秒）
                if (this.chasePauseTimer >= 120) {
                    this.chasePaused = true;
                    this.chasePauseTimer = 0;
                    this.vx = 0;
                    return;
                }
            }

            if (Math.abs(dx) > 0.5) {
                this.vx = dx > 0 ? this.moveSpeed : -this.moveSpeed;
                this.facingRight = dx > 0;
            } else {
                this.vx = 0;
            }
        } else if (this.isChasing) {
            // 見失った → 元の位置へ戻る
            this.chasePauseTimer = 0;
            this.chasePaused = false;
            this.returnToOrigin();
        } else {
            this.vx = 0;
        }
    }

    aerialChaseWithReturn(engine) {
        if (!engine.player) {
            this.returnToOriginAerial();
            return;
        }

        const dx = engine.player.x - this.x;
        const dy = engine.player.y - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < this.detectionRange) {
            this.isChasing = true;
            // 重力なしで接近
            if (Math.abs(dx) > 0.3) {
                this.vx = dx > 0 ? this.moveSpeed : -this.moveSpeed;
                this.facingRight = dx > 0;
            } else {
                this.vx = 0;
            }
            if (Math.abs(dy) > 0.3) {
                this.vy = dy > 0 ? this.moveSpeed : -this.moveSpeed;
            } else {
                this.vy = 0;
            }
        } else if (this.isChasing) {
            this.returnToOriginAerial();
        } else {
            this.vx = 0;
            this.vy = 0;
        }
    }

    returnToOrigin() {
        const dx = this.originX - this.x;
        if (Math.abs(dx) > 0.2) {
            this.vx = dx > 0 ? this.moveSpeed : -this.moveSpeed;
            this.facingRight = dx > 0;
        } else {
            this.vx = 0;
            this.x = this.originX;
            this.isChasing = false;
        }
    }

    returnToOriginAerial() {
        const dx = this.originX - this.x;
        const dy = this.originY - this.y;
        if (Math.abs(dx) > 0.2) {
            this.vx = dx > 0 ? this.moveSpeed : -this.moveSpeed;
            this.facingRight = dx > 0;
        } else {
            this.vx = 0;
        }
        if (Math.abs(dy) > 0.2) {
            this.vy = dy > 0 ? this.moveSpeed : -this.moveSpeed;
        } else {
            this.vy = 0;
        }
        if (Math.abs(dx) < 0.2 && Math.abs(dy) < 0.2) {
            this.x = this.originX;
            this.y = this.originY;
            this.isChasing = false;
        }
    }

    // とっしん（地上）
    rushGround(engine) {
        const backSpeed = this.moveSpeed * 0.5; // ゆっくり後退
        const rushSpeed = this.moveSpeed * 4;   // 4倍の速さ
        const rushMaxDist = 4;                  // 4タイル

        // プレイヤー方向を見る
        if (engine.player && this.rushPhase === 'idle') {
            this.facingRight = engine.player.x > this.x;
        }

        switch (this.rushPhase) {
            case 'idle':
                // 開始：後退フェーズへ
                this.rushStartX = this.x;
                this.rushPhase = 'back';
                break;
            case 'back':
                // 1タイル分ゆっくり後退
                const backDir = this.facingRight ? -1 : 1;
                const backDist = Math.abs(this.x - this.rushStartX);
                if (backDist < 1) {
                    this.vx = backDir * backSpeed;
                } else {
                    this.vx = 0;
                    this.rushStartX = this.x;
                    this.rushPhase = 'rush';
                    this.animFrame = 0;
                }
                break;
            case 'rush':
                // 前方へ突進
                const rushDir = this.facingRight ? 1 : -1;
                const rushDist = Math.abs(this.x - this.rushStartX);
                const wallCheck = this.facingRight ? Math.floor(this.x + this.width + 0.1) : Math.floor(this.x - 0.1);
                if (rushDist < rushMaxDist && this.checkTileCollision(engine, wallCheck, Math.floor(this.y + this.height / 2)) !== 1) {
                    this.vx = rushDir * rushSpeed;
                } else {
                    this.vx = 0;
                    this.rushPhase = 'return';
                }
                break;
            case 'return':
                // 元の位置へ戻る（後ずさり：向きは変えない）
                const dxReturn = this.originX - this.x;
                if (Math.abs(dxReturn) > 0.2) {
                    // 向きを変えずに戻る（後ずさり）
                    this.vx = dxReturn > 0 ? this.moveSpeed : -this.moveSpeed;
                } else {
                    this.x = this.originX;
                    this.vx = 0;
                    this.rushPhase = 'idle';
                }
                break;
        }
    }

    // とっしん（空中）
    rushAerial(engine) {
        const backSpeed = this.moveSpeed * 0.5;
        const rushSpeed = this.moveSpeed * 4;
        const rushMaxDist = 4;

        // プレイヤー方向を見る
        if (engine.player && this.rushPhase === 'idle') {
            this.facingRight = engine.player.x > this.x;
        }

        switch (this.rushPhase) {
            case 'idle':
                this.rushStartX = this.x;
                this.rushPhase = 'back';
                this.vy = 0;
                break;
            case 'back':
                const backDir = this.facingRight ? -1 : 1;
                const backDist = Math.abs(this.x - this.rushStartX);
                if (backDist < 1) {
                    this.vx = backDir * backSpeed;
                    this.vy = 0;
                } else {
                    this.vx = 0;
                    this.rushStartX = this.x;
                    this.rushPhase = 'rush';
                    this.animFrame = 0;
                }
                break;
            case 'rush':
                const rushDir = this.facingRight ? 1 : -1;
                const rushDist = Math.abs(this.x - this.rushStartX);
                const wallCheck = this.facingRight ? Math.floor(this.x + this.width + 0.1) : Math.floor(this.x - 0.1);
                if (rushDist < rushMaxDist && this.checkTileCollision(engine, wallCheck, Math.floor(this.y + this.height / 2)) !== 1) {
                    this.vx = rushDir * rushSpeed;
                    this.vy = 0;
                } else {
                    this.vx = 0;
                    this.rushPhase = 'return';
                }
                break;
            case 'return':
                // 元の位置へ戻る（後ずさり：向きは変えない）
                const dxReturn = this.originX - this.x;
                const dyReturn = this.originY - this.y;
                if (Math.abs(dxReturn) > 0.2) {
                    // 向きを変えずに戻る（後ずさり）
                    this.vx = dxReturn > 0 ? this.moveSpeed : -this.moveSpeed;
                } else {
                    this.vx = 0;
                }
                if (Math.abs(dyReturn) > 0.2) {
                    this.vy = dyReturn > 0 ? this.moveSpeed : -this.moveSpeed;
                } else {
                    this.vy = 0;
                }
                if (Math.abs(dxReturn) < 0.2 && Math.abs(dyReturn) < 0.2) {
                    this.x = this.originX;
                    this.y = this.originY;
                    this.rushPhase = 'idle';
                }
                break;
        }
    }

    // ジグザグ（地上）: 3歩前進 → 2歩後退を繰り返す
    zigzagGround(engine) {
        const forwardDist = 3;
        const backwardDist = 2;
        const targetDist = this.zigzagPhase === 'forward' ? forwardDist : backwardDist;
        const moved = Math.abs(this.x - this.zigzagPhaseStartX);

        if (moved >= targetDist) {
            this.zigzagPhase = this.zigzagPhase === 'forward' ? 'backward' : 'forward';
            this.zigzagPhaseStartX = this.x;
        }

        const moveDir = this.zigzagPhase === 'forward' ? this.zigzagDir : -this.zigzagDir;

        // 壁・崖判定（障害物接触で全体方向を反転）
        const checkX = moveDir > 0 ? Math.floor(this.x + this.width + 0.1) : Math.floor(this.x - 0.1);
        const wallY = Math.floor(this.y + this.height / 2);
        const footY = Math.floor(this.y + this.height + 0.1);
        const hitWall = this.checkTileCollision(engine, checkX, wallY) === 1;
        const hitCliff = this.onGround && this.checkTileCollision(engine, checkX, footY) === 0;

        if (hitWall || hitCliff) {
            this.zigzagDir *= -1;
            this.zigzagPhase = 'forward';
            this.zigzagPhaseStartX = this.x;
        }

        const actualDir = this.zigzagPhase === 'forward' ? this.zigzagDir : -this.zigzagDir;
        this.facingRight = actualDir > 0;
        this.vx = actualDir * this.moveSpeed;
    }

    // ジグザグ（空中）: 水平移動 + サイン波による滑らかな上下飛行（ブロック当たり判定なし）
    zigzagAerial() {
        const maxRange = 6;
        const waveFreq = 0.05;                        // ラジアン/フレーム（約2秒で1周期）
        const waveAmplitude = this.moveSpeed * 1.5;   // 上下幅

        this.zigzagTime++;

        // 水平移動（距離制限のみで反転、壁・ブロック判定なし）
        const distX = this.x - this.originX;
        if (this.facingRight && distX >= maxRange) {
            this.facingRight = false;
        } else if (!this.facingRight && distX <= -maxRange) {
            this.facingRight = true;
        }

        this.vx = this.facingRight ? this.moveSpeed : -this.moveSpeed;
        this.vy = Math.sin(this.zigzagTime * waveFreq) * waveAmplitude;
    }

    updateState() {
        if (this.isAttacking) {
            this.state = 'attack';
        } else if (this.onLadder) {
            this.state = 'climb';
        } else if (!this.onGround && !this.isAerial && this.behavior !== 'clinging') {
            this.state = 'jump';
        } else if (this.vx !== 0 || this.vy !== 0) {
            this.state = 'walk';
        } else {
            this.state = 'idle';
        }
    }

    getSpriteSlot() {
        // とっしん突進中は attackスプライトを直接返す（this.state 経由に依存しない確実な経路）
        if (this.behavior === 'rush' && this.rushPhase === 'rush') {
            if (this.template?.sprites?.attack?.frames?.length > 0) return 'attack';
            return this.template?.sprites?.walk?.frames?.length > 0 ? 'walk' : 'idle';
        }

        let slot = this.state;

        // attack スプライトがない場合は、他の状態にフォールバック
        if (slot === 'attack' && !(this.template?.sprites?.attack?.frames?.length > 0)) {
            if (this.onLadder) slot = 'climb';
            else if (!this.onGround && !this.isAerial && this.behavior !== 'clinging') slot = 'jump';
            else if (this.vx !== 0) slot = 'walk';
            else slot = 'idle';
        }

        switch (slot) {
            case 'attack': return 'attack';
            case 'climb':
                if (this.template?.sprites?.climb?.frames?.length > 0) return 'climb';
                if (this.template?.sprites?.walk?.frames?.length > 0) return 'walk';
                return 'idle';
            case 'jump': return this.template?.sprites?.jump?.frames?.length > 0 ? 'jump' : 'idle';
            case 'walk': return this.template?.sprites?.walk?.frames?.length > 0 ? 'walk' : 'idle';
            default: return 'idle';
        }
    }

    shoot(engine) {
        const shotSprite = this.template?.sprites?.shot?.frames?.[0];
        if (shotSprite === undefined) return;

        const shotType = this.template?.config?.shotType || 'straight';

        this.isAttacking = true;
        // 近接は武器表示時間と揃える。他は15F。
        this.attackTimer = shotType === 'melee' ? ProjectileManager.MELEE_DURATION : 15;
        this.shotCooldown = this.shotInterval;
        this.animFrame = 0;
        this.animTimer = 0;
        const direction = this.facingRight ? 1 : -1;
        // 速度設定: shotSpeed 1（0.06）～5（0.2）
        const shotSpeedConfig = this.template?.config?.shotSpeed ?? 3;
        const baseSpeed = 0.06 + (shotSpeedConfig - 1) * 0.035; // 1=0.06, 3=0.13, 5=0.2

        // スプライトの中心をキャラ中心に合わせるため、スプライトサイズに応じた左上座標を計算する
        const shotSpriteSize = App.projectData?.sprites?.[shotSprite]?.size === 2 ? 2 : 1;
        const cx = this.x + this.width / 2;
        const cy = this.y + this.height / 2;
        let startX = cx - shotSpriteSize / 2;
        let startY = cy - shotSpriteSize / 2;

        // 武器タイプによって発射位置をずらす
        // 水平発射系: ショットスプライトの中心がキャラの端に来るよう、キャラ幅に応じてシフト
        // （1x1キャラでも2x2キャラでも見た目の位置を揃える）
        if (['straight', 'arc', 'boomerang', 'pinball'].includes(shotType)) {
            startX += (this.facingRight ? this.width / 2 : -this.width / 2);
        } else if (shotType === 'rise') {
            startY -= this.height / 2;
        } else if (shotType === 'drop') {
            startY += this.height / 2;
        }

        // ProjectileManager で統一管理
        ProjectileManager.createAndAddProjectiles(engine, {
            shotType: shotType,
            owner: 'enemy',
            ownerEntity: this,
            startX: startX,
            startY: startY,
            facingRight: this.facingRight,
            baseSpeed: baseSpeed,
            shotMaxRange: this.shotMaxRange,
            templateIdx: this.templateIdx,
            shotSprite: shotSprite,
            ownerEnemy: this  // melee, orbit 用
        });
    }

    takeDamage(fromRight) {
        this.lives--;
        this.damageFlashTimer = 10; // 白点滅（10フレーム）
        if (this.lives <= 0) {
            this.die(fromRight);
        }
    }

    die(fromRight) {
        this.isDying = true;
        this.frozen = false; // 死亡時は休眠解除（描画されるように）
        this.deathFromRight = fromRight;
        // ドロップアイテム用に死亡時の位置を記録
        this.deathX = this.x;
        this.deathY = this.y;
        this.vy = 0;
        this.vx = 0;

        const hasDeathAnim = (this.template?.sprites?.death?.frames?.length ?? 0) > 0;
        if (hasDeathAnim) {
            // 位置固定でワンショット再生 → 待機後に消滅
            this.deathAnimActive = true;
            this.deathAnimFrame = 0;
            this.deathAnimTimer = 0;
            this.deathAnimFinished = false;
            this.deathAnimPostTimer = 0;
            this.damageFlashTimer = 0;
            this.deathFlashPhase = false;
        } else {
            this.damageFlashTimer = 10; // 死亡時も白点滅
            this.deathFlashPhase = true; // 点滅中は落下しない
        }
    }

    _updateDeathAnim() {
        const spr = this.template?.sprites?.death;
        const frames = spr?.frames || [];
        const speed = spr?.speed ?? 4;
        const interval = Math.max(1, Math.floor(60 / speed));

        if (!this.deathAnimFinished) {
            this.deathAnimTimer++;
            if (this.deathAnimTimer >= interval) {
                this.deathAnimTimer = 0;
                if (this.deathAnimFrame < frames.length - 1) {
                    this.deathAnimFrame++;
                } else {
                    this.deathAnimFinished = true;
                }
            }
            return;
        }
        // 最終フレーム静止後、少し待ってから消滅
        this.deathAnimPostTimer++;
        if (this.deathAnimPostTimer >= 20) {
            this.deathTimer = 121; // game-physics 側で除去対象になる
        }
    }

    handleHorizontalCollision(engine) {
        PhysicsHandler.handleHorizontalCollision(this, this._getLadderAwareEngine(engine), this.isDying, {
            onFacingRightUpdate: (shouldFaceRight) => {
                this.facingRight = shouldFaceRight;
            }
        });
    }

    handleVerticalCollision(engine) {
        if (this.isDying) return;
        PhysicsHandler.handleVerticalCollision(this, this._getLadderAwareEngine(engine), {});
    }

    // 非はしご敵向け: はしごタイルを壁として扱うエンジンラッパーを返す
    _getLadderAwareEngine(engine) {
        const spawnerTiles = engine.spawnerTiles;
        const hasSpawners = spawnerTiles && spawnerTiles.size > 0;
        const ladderActive = !this.isLadderEnemy && engine.ladderTiles && engine.ladderTiles.size > 0;
        if (!ladderActive && !hasSpawners) return engine;
        const ladderTiles = engine.ladderTiles;
        const origGet = engine.getCollision.bind(engine);
        return new Proxy(engine, {
            get(target, prop) {
                if (prop === 'getCollision') {
                    return (x, y) => {
                        const key = `${Math.floor(x)},${Math.floor(y)}`;
                        // 敵にとって巣穴タイルは非衝突（出現時の押し出し防止）
                        if (hasSpawners && spawnerTiles.has(key)) return 0;
                        if (ladderActive && ladderTiles.has(key)) return 1;
                        return origGet(x, y);
                    };
                }
                const val = target[prop];
                return typeof val === 'function' ? val.bind(target) : val;
            }
        });
    }

    // 静的マップおよびギミックブロックを考慮して壁・床判定を行うヘルパー
    checkTileCollision(engine, tx, ty) {
        // 非はしご敵にとって、はしごタイルは壁
        if (!this.isLadderEnemy && engine.ladderTiles && engine.ladderTiles.has(`${tx},${ty}`)) return 1;
        // 通常の地形判定
        const normalCol = engine.getCollision(tx, ty);
        if (normalCol === 1) return 1;

        // ギミックブロックの判定
        if (engine.gimmickBlocks) {
            for (const block of engine.gimmickBlocks) {
                if (block.state === 'falling') continue;
                // ブロックの当たり判定（移動中は小数が含まれる可能性があるためfloorでタイル座標を取る）
                if (Math.floor(block.x) === tx && Math.floor(block.y) === ty) {
                    return 1;
                }
            }
        }
        return 0; // 衝突なし
    }

    render(ctx, tileSize, camera) {
        if (!this.template) return;

        // 当たり判定の中心座標（下端基準）- Playerと同じ方式
        const hitboxCenterX = this.x + this.width / 2;
        const hitboxBottom = this.y + this.height;

        let spriteSlot, frames, spriteIdx, sprite;
        if (this.deathAnimActive) {
            const spr = this.template?.sprites?.death;
            frames = spr?.frames || [];
            spriteIdx = frames[this.deathAnimFrame] ?? frames[0];
            sprite = App.projectData.sprites[spriteIdx];
        } else {
            spriteSlot = this.getSpriteSlot();
            frames = this.template?.sprites?.[spriteSlot]?.frames || this.template?.sprites?.idle?.frames || [];
            spriteIdx = frames[this.animFrame] ?? frames[0];
            sprite = App.projectData.sprites[spriteIdx];
        }

        if (sprite) {
            const palette = App.nesPalette;
            const spriteSize = sprite.size || 1;
            const dimension = spriteSize === 2 ? 32 : 16;
            const tileCount = spriteSize === 2 ? 2 : 1;
            const renderSize = tileSize * tileCount;
            const pixelSize = renderSize / dimension;

            // スプライトを当たり判定に対して下端寄せ＆横軸中央寄せで描画
            const spriteDrawX = Math.floor((hitboxCenterX - tileCount / 2 - camera.x) * tileSize);
            const spriteDrawY = Math.floor((hitboxBottom - tileCount - camera.y) * tileSize);

            const centerX = spriteDrawX + renderSize / 2;
            const centerY = spriteDrawY + renderSize / 2;

            ctx.save();
            ctx.translate(centerX, centerY);

            if (this.isDying && !this.deathAnimActive) {
                // 死亡時は上下反転（deathアニメ中は反転しない）
                ctx.scale(1, -1);
            } else if (this.behavior === 'clinging' && !this.clingLanding) {
                // はりつき時は面に応じて回転
                ctx.rotate(this.clingAngle);
            }

            // 左右反転（facingRight に基づく）
            if (!this.facingRight) ctx.scale(-1, 1);

            ctx.translate(-renderSize / 2, -renderSize / 2);

            for (let y = 0; y < dimension; y++) {
                for (let x = 0; x < dimension; x++) {
                    const colorIndex = sprite.data[y]?.[x];
                    if (colorIndex >= 0) {
                        // ダメージ点滅中は白色（deathアニメ中は白点滅しない）
                        if (!this.deathAnimActive && this.damageFlashTimer > 0 && this.damageFlashTimer % 2 === 0) {
                            ctx.fillStyle = '#FFFFFF';
                        } else {
                            ctx.fillStyle = palette[colorIndex];
                        }
                        ctx.fillRect(x * pixelSize, y * pixelSize, pixelSize, pixelSize);
                    }
                }
            }

            ctx.restore();
        }
    }
}
