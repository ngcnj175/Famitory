/**
 * PixelGameKit - プレイヤー（完全版）
 */

class Player {
    constructor(tileX, tileY, template = null, templateIdx = undefined) {
        this.startX = tileX;
        this.startY = tileY;
        this.x = tileX;
        this.y = tileY;
        this.vx = 0;
        this.vy = 0;

        // 当たり判定サイズ（スプライト描画サイズと一致させる）
        // 32x32スプライトは2.0x2.0、16x16は1.0x1.0
        const idleSpriteIdx = template?.sprites?.idle?.frames?.[0];
        const sprite = App.projectData?.sprites?.[idleSpriteIdx];
        const spriteSize = sprite?.size || 1;
        this.width = spriteSize === 2 ? 2.0 : 1.0;
        this.height = spriteSize === 2 ? 2.0 : 1.0;

        this.onGround = false;
        this.onLadder = false;
        this.facingRight = true;

        // テンプレート情報
        this.template = template;
        this.templateIdx = templateIdx; // アニメーション用
        this.animFrame = 0;
        this.animTimer = 0;

        // 物理パラメータ（config値を反映: 1-20のスケールを実際の値に変換）
        const speedConfig = template?.config?.speed ?? 5;
        const jumpConfig = template?.config?.jumpPower ?? 8;
        this.moveSpeed = 0.05 + (speedConfig / 10) * 0.1; // 1=0.06, 5=0.1, 10=0.15
        this.jumpPower = -0.16 - (jumpConfig / 20) * 0.24; // 1=-0.172, 8=-0.256, 20=-0.4
        this.gravity = 0.013;
        this.maxFallSpeed = 0.32;

        // Bダッシュ
        this.bDashEnabled = template?.config?.bDash || false;
        this.dashSpeed = this.moveSpeed;
        this._dashAccel = this.moveSpeed * 0.5 / 30;
        this._bHoldTimer = 0;
        this._bDashActive = false;
        this._bKeyWasPressed = false;
        // ダッシュジャンプ用: Bを離した後の猶予窓
        this._dashReleaseTimer = 0;
        this._dashSpeedAtRelease = this.moveSpeed;
        // 空中制御の水平速度上限（ジャンプ離陸時に凍結）
        this._airVx = this.moveSpeed;
        // 2段ジャンプ時の水平速度減衰タイマー（カクつき防止で緩やかに減速）
        this._doubleJumpDecayTimer = 0;
        this._doubleJumpStartAirVx = this.moveSpeed;

        // ダメージシステム
        const templateLives = template?.config?.life || 3;
        this.lives = templateLives;
        this.maxLives = templateLives;
        this.invincible = false;
        this.invincibleTimer = 0;
        this.invincibleDuration = 120;
        // アイテム取得エフェクト（見た目のみ・ダメージ判定には影響しない）
        this.whiteFlashTimer = 0;       // ライフアップ/武器: 白点灯（1回）
        this.whiteFlashDuration = 10;   // 約0.17秒だけ白く点灯
        this.transformFlashTimer = 0;   // 変身: 無敵時と同じ明滅
        this.transformFlashDuration = 24; // 約0.4秒
        this.isKnockback = false; // ノックバック中フラグ
        this.isDead = false;
        this.deathParticles = [];
        // 踏みつけ直後の接触ダメージ無効猶予（バウンド上昇中の再接触で被弾しないため）
        this.stompGraceTimer = 0;

        // デッドアニメ（deathスプライト登録時に演出を差し替え）
        this.deathAnimActive = false;
        this.deathAnimIsDeath = false;
        this.deathAnimFrame = 0;
        this.deathAnimTimer = 0;
        this.deathAnimFinished = false;
        this.deathAnimPostTimer = 0;

        // 状態
        this.state = 'idle';
        this.isAttacking = false;
        this.attackTimer = 0;

        // スター無敵
        this.starPower = false;
        this.starTimer = 0;
        this.starDuration = 300; // 5秒

        // SHOT設定
        this.shotMaxRange = (template?.config?.shotMaxRange || 0) * 2;
        this.attackCooldown = 0;

        // W JUMP（2段ジャンプ）
        this.wJumpEnabled = template?.config?.wJump || false;
        this.canDoubleJump = false;
        this.hasDoubleJumped = false;

        // 武器使用可能フラグ（weaponFromStart設定に基づく）
        this.hasWeapon = template?.config?.weaponFromStart ?? true;

        // カギ所持フラグ
        this.hasKey = false;

        // 喜びジャンプ（クリア演出用）
        this.joyJumpActive = false;
        this.joyJumpStartY = 0;
    }

    // SE再生ヘルパー: stage.se の該当カテゴリ・キーから音を引く
    // key: 'jump'|'attack'|'damage'|'enemyDefeat'（player）
    //    | 'coin'|'powerup'|'keyItem'（item）
    //    | 'blockBreak'|'doorUnlock'|'explosion'（env）
    playSE(seKey) {
        if (typeof NesAudio === 'undefined') return;
        const se = App.projectData?.stage?.se;
        if (!se) return;

        let seType = null;
        if      (se.player && seKey in se.player) seType = se.player[seKey];
        else if (se.item   && seKey in se.item)   seType = se.item[seKey];
        else if (se.env    && seKey in se.env)    seType = se.env[seKey];

        if (!seType) return;
        NesAudio.playSE(seType);
    }

    update(engine) {
        // デッドアニメ再生中は位置固定で演出のみ進める
        if (this.deathAnimActive) {
            this._updateDeathAnim();
            return;
        }
        if (this.isDead) {
            if (this.isDying) {
                this.deathTimer++;
                this.vy += 0.02;
                this.y += this.vy;
                this.x += this.vx;
                this.deathRotation += this.deathRotationSpeed;
            }
            return;
        }

        // アイテム取得エフェクトのタイマー更新（描画専用）
        if (this.whiteFlashTimer > 0) this.whiteFlashTimer--;
        if (this.transformFlashTimer > 0) this.transformFlashTimer--;

        // 無敵時間更新
        if (this.invincible) {
            this.invincibleTimer--;
            if (this.invincibleTimer <= 0) {
                this.invincible = false;
                // 無敵終了時にvxをリセット（ノックバック停止）
                if (!this.starPower) {
                    this.vx = 0;
                }
            }
        }

        // スター無敵更新
        if (this.starPower) {
            this.starTimer--;
            if (this.starTimer <= 0) {
                this.starPower = false;
                // ステージBGMに戻す
                if (typeof GameEngine !== 'undefined') {
                    GameEngine.playBgm('stage');
                }
            }
        }

        // 攻撃クールダウン
        if (this.attackCooldown > 0) {
            this.attackCooldown--;
        }

        // 攻撃中タイマー
        if (this.isAttacking) {
            this.attackTimer--;
            if (this.attackTimer <= 0) {
                this.isAttacking = false;
            }
        }

        // 踏みつけ猶予タイマー
        if (this.stompGraceTimer > 0) {
            this.stompGraceTimer--;
        }

        // はしご判定
        this.onLadder = engine.isOnLadder(this.x, this.y, this.width, this.height);

        this.handleInput(engine);

        // 重力（はしご上では無効、ただしノックバック中は適用）
        if (!this.onLadder || this.isKnockback) {
            this.vy += this.gravity;
            if (this.vy > this.maxFallSpeed) {
                this.vy = this.maxFallSpeed;
            }
        }

        // 移動と衝突
        this.x += this.vx;
        this.handleHorizontalCollision(engine);
        this.y += this.vy;
        this.handleVerticalCollision(engine);

        // ギミックブロックに乗っている場合、ブロックと一緒に移動
        if (this.ridingGimmickBlock) {
            this.x += this.ridingGimmickBlock.vx;
            this.y = this.ridingGimmickBlock.y - this.height;
        }

        // 画面外落下で即死（パーティクルなし）
        const stageHeight = App.projectData.stage?.height || 16;
        if (this.y > stageHeight + 1) {
            this.isDead = true;
            this.deathParticles = []; // パーティクルなし
            return;
        }

        // 状態決定
        this.updateState();

        // アニメーション
        this.updateAnimation();
    }

    updateState() {
        if (this.isAttacking) {
            this.state = 'attack';
        } else if (this.onLadder && (this.vx !== 0 || this.vy !== 0)) {
            this.state = 'climb';
        } else if (this.onLadder) {
            this.state = 'climb';
        } else if (!this.onGround) {
            this.state = 'jump';
        } else if (this.vx !== 0) {
            this.state = 'walk';
        } else {
            this.state = 'idle';
        }
    }

    updateAnimation() {
        const spriteSlot = this.getSpriteSlot();
        const frames = this.template?.sprites?.[spriteSlot]?.frames || [];

        // 近接攻撃中はテンプレートの speed に従って1回再生＋最終フレーム維持
        if (spriteSlot === 'attack' && this.template?.config?.shotType === 'melee' && frames.length > 0) {
            this.animTimer++;
            const meleeSpeed = this.template?.sprites?.[spriteSlot]?.speed ?? 4;
            const interval = Math.max(1, Math.floor(60 / meleeSpeed));
            this.animFrame = Math.min(Math.floor(this.animTimer / interval), frames.length - 1);
            return;
        }

        this.animTimer++;
        let speed = this.template?.sprites?.[spriteSlot]?.speed ?? 4;
        // ダッシュ中は歩きアニメを速度に合わせて加速（walk登録時のみ、walk状態は接地時のみ成立）
        if (spriteSlot === 'walk' && this.dashSpeed > this.moveSpeed) {
            speed *= this.dashSpeed / this.moveSpeed;
        }
        // スプライトエディターと同等のタイミング（speed = 秒間フレーム数）
        const interval = Math.max(1, Math.floor(60 / speed));
        if (this.animTimer >= interval) {
            this.animTimer = 0;
            if (frames.length > 0) {
                this.animFrame = (this.animFrame + 1) % frames.length;
            }
        }
    }

    getSpriteSlot() {
        switch (this.state) {
            case 'attack':
                return this.template?.sprites?.attack?.frames?.length > 0 ? 'attack' : 'idle';
            case 'climb':
                if (this.template?.sprites?.climb?.frames?.length > 0) return 'climb';
                if (this.template?.sprites?.walk?.frames?.length > 0) return 'walk';
                return 'idle';
            case 'jump':
                return this.template?.sprites?.jump?.frames?.length > 0 ? 'jump' : 'idle';
            case 'walk':
                return this.template?.sprites?.walk?.frames?.length > 0 ? 'walk' : 'idle';
            default:
                return 'idle';
        }
    }

    handleInput(engine) {
        // ノックバック中のみ操作をスキップ（着地後は即操作可能）
        if (this.isKnockback) {
            return;
        }

        // Bボタン: 立ち上がりで攻撃1発、長押しでダッシュ（bDash ON時）
        const bNow = GameController.isPressed('b');
        if (bNow && !this._bKeyWasPressed) {
            this._bHoldTimer = 0;
            if (this.shotMaxRange > 0 && this.attackCooldown <= 0) {
                this.attack(engine);
            }
        }
        if (bNow) {
            this._bHoldTimer++;
            if (this.bDashEnabled && this._bHoldTimer >= 10) {
                this._bDashActive = true;
            }
        } else {
            // Bを離した瞬間、ダッシュ中だったら猶予窓を開く
            if (this._bDashActive) {
                this._dashSpeedAtRelease = this.dashSpeed;
                this._dashReleaseTimer = 15;
            }
            this._bDashActive = false;
            this._bHoldTimer = 0;
        }
        this._bKeyWasPressed = bNow;
        if (this._dashReleaseTimer > 0) this._dashReleaseTimer--;

        const leftPressed = GameController.isPressed('left');
        const rightPressed = GameController.isPressed('right');
        const isMovingH = leftPressed || rightPressed;

        // ダッシュ速度の更新
        if (this._bDashActive && this.onGround && isMovingH) {
            this.dashSpeed = Math.min(this.dashSpeed + this._dashAccel, this.moveSpeed * 1.5);
        } else if (this.dashSpeed > this.moveSpeed) {
            this.dashSpeed = Math.max(this.dashSpeed * 0.92, this.moveSpeed);
        }

        // 水平速度の設定
        if (this.onGround || this.onLadder) {
            this.vx = 0;
            if (leftPressed)  { this.vx = -this.dashSpeed; this.facingRight = false; }
            if (rightPressed) { this.vx =  this.dashSpeed; this.facingRight = true;  }
        } else {
            // 2段ジャンプ時: _airVx を 15 フレームで moveSpeed まで線形減衰
            if (this._doubleJumpDecayTimer > 0) {
                this._doubleJumpDecayTimer--;
                const t = this._doubleJumpDecayTimer / 15;
                this._airVx = this.moveSpeed + (this._doubleJumpStartAirVx - this.moveSpeed) * t;
                // vx が新 _airVx を超えていれば緩やかに下げる
                if (Math.abs(this.vx) > this._airVx) {
                    this.vx = Math.sign(this.vx) * this._airVx;
                }
            }
            // 空中: SMB風制御。_airVx が同方向の上限、逆方向は moveSpeed 上限
            const airAccel = this.moveSpeed / 15;
            const maxAir = Math.max(this._airVx, this.moveSpeed);
            if (rightPressed) {
                this.facingRight = true;
                if (this.vx < 0) {
                    this.vx = Math.min(this.vx + airAccel, this.moveSpeed);
                } else {
                    this.vx = Math.min(this.vx + airAccel, maxAir);
                }
            } else if (leftPressed) {
                this.facingRight = false;
                if (this.vx > 0) {
                    this.vx = Math.max(this.vx - airAccel, -this.moveSpeed);
                } else {
                    this.vx = Math.max(this.vx - airAccel, -maxAir);
                }
            }
            // 無入力: vx維持（慣性）
        }

        // はしご上では上下移動（十字キー）、ジャンプ無効（最上部のみジャンプ可）
        if (this.onLadder) {
            if (GameController.isPressed('up')) {
                this.vy = -this.moveSpeed;
            } else if (GameController.isPressed('down')) {
                this.vy = this.moveSpeed;
            } else {
                this.vy = 0; // 上下キー離すと停止
            }

            // はしご最上部でのジャンプ許可
            const atLadderTop = engine.isAtLadderTop(this.x, this.y, this.width, this.height);
            if (atLadderTop && GameController.isPressed('a') && !this._jumpKeyWasPressed) {
                this.vy = this.jumpPower;
                this.onGround = false;
                this.onLadder = false;
                this.hasDoubleJumped = false;
                this.canDoubleJump = this.wJumpEnabled;
                this._airVx = this.moveSpeed;
                this.playSE('jump');
                this._jumpKeyWasPressed = GameController.isPressed('a');
                return;
            }

            this._jumpKeyWasPressed = GameController.isPressed('a');
            // はしご上は移動速度を50%に減速
            this.vx *= 0.5;
            this.vy *= 0.5;
            return; // はしご上での基本処理終了
        }

        // ジャンプ処理（エッジ入力：押した瞬間のみ受け付ける）
        if (GameController.isPressed('a') && !this._jumpKeyWasPressed) {
            if (this.onGround) {
                this.vy = this.jumpPower;
                this.onGround = false;
                this.hasDoubleJumped = false;
                this.canDoubleJump = this.wJumpEnabled;

                // ダッシュジャンプ判定: 水平速度を決定
                let jumpSpeed;
                if (this._bDashActive) {
                    // B+A同時押し（PC等）: 減速0、現ダッシュ速度そのまま
                    jumpSpeed = this.dashSpeed;
                } else if (this._dashReleaseTimer > 0) {
                    // 猶予窓内: 残り時間で線形補間
                    const t = this._dashReleaseTimer / 15;
                    jumpSpeed = this.moveSpeed + (this._dashSpeedAtRelease - this.moveSpeed) * t;
                } else {
                    jumpSpeed = this.moveSpeed;
                }
                this._airVx = jumpSpeed;
                if (rightPressed)     this.vx =  jumpSpeed;
                else if (leftPressed) this.vx = -jumpSpeed;
                this._dashReleaseTimer = 0;

                this.playSE('jump');
            } else if (this.wJumpEnabled && this.canDoubleJump && !this.hasDoubleJumped) {
                // 2段ジャンプ: 水平慣性は即リセットせず15フレームで徐々に減衰
                this.vy = this.jumpPower;
                this.hasDoubleJumped = true;
                this.canDoubleJump = false;
                this.dashSpeed = this.moveSpeed;
                const currentSpeed = Math.abs(this.vx);
                if (currentSpeed > this.moveSpeed) {
                    this._airVx = currentSpeed;
                    this._doubleJumpStartAirVx = currentSpeed;
                    this._doubleJumpDecayTimer = 15;
                } else {
                    this._airVx = this.moveSpeed;
                    this._doubleJumpDecayTimer = 0;
                }
                this.playSE('jump');
            }
        }
        this._jumpKeyWasPressed = GameController.isPressed('a');
    }

    attack(engine) {
        // 武器を持っていない場合は攻撃不可
        if (!this.hasWeapon) return;

        // 武器の基本スプライト未登録時は攻撃不可（SEも鳴らさない）
        if (this.template?.sprites?.shot?.frames?.[0] === undefined) return;

        // ダメージによる無敵中（starPower以外）は攻撃不可
        if (this.invincible && !this.starPower) return;

        this.isAttacking = true;
        // 近接は武器表示時間と揃える。他は15F。
        const shotTypeForTimer = this.template?.config?.shotType || 'straight';
        this.attackTimer = shotTypeForTimer === 'melee' ? ProjectileManager.MELEE_DURATION : 15;
        // 連射設定: shotRate 1（50フレーム）～5（10フレーム）
        const shotRateConfig = this.template?.config?.shotRate ?? 3;
        this.attackCooldown = Math.round(50 - (shotRateConfig - 1) * 10); // 1=50, 3=30, 5=10
        this.animFrame = 0;
        this.animTimer = 0;

        // SE再生
        this.playSE('attack');

        // SHOTプロジェクタイル発射
        const shotSprite = this.template?.sprites?.shot?.frames?.[0];
        if (shotSprite !== undefined) {
            const shotType = this.template?.config?.shotType || 'straight';
            const direction = this.facingRight ? 1 : -1;
            // 速度設定: shotSpeed 1（0.1）～5（0.35）
            const shotSpeedConfig = this.template?.config?.shotSpeed ?? 3;
            const baseSpeed = 0.1 + (shotSpeedConfig - 1) * 0.0625; // 1=0.1, 3=0.225, 5=0.35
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
                owner: 'player',
                ownerEntity: this,
                startX: startX,
                startY: startY,
                facingRight: this.facingRight,
                baseSpeed: baseSpeed,
                shotMaxRange: this.shotMaxRange,
                templateIdx: this.templateIdx,
                shotSprite: shotSprite
            });
        }
    }

    takeDamage(fromRight) {
        if (this.invincible || this.isDead || this.starPower) return;

        this.lives--;

        // SE再生
        this.playSE('damage');

        const willDie = this.lives <= 0;
        const hasDeathAnim = (this.template?.sprites?.death?.frames?.length ?? 0) > 0;
        const alsoOnDamage = !!this.template?.config?.deathOnDamage;
        const useDeathAnim = hasDeathAnim && (willDie || alsoOnDamage);

        if (useDeathAnim) {
            this._startDeathAnim(willDie);
            return;
        }

        if (willDie) {
            this.die();
        } else {
            this.invincible = true;
            this.invincibleTimer = this.invincibleDuration;
            this.isKnockback = true; // ノックバック開始
            this.vy = -0.2; // 強く（gravity 0.013 で arc 高さ約 1.5 タイル）
            // 向いている方向の逆に飛ばされる
            this.vx = this.facingRight ? -0.12 : 0.12; // 強く
            this.onGround = false;
        }
    }

    _startDeathAnim(isDeath) {
        this.deathAnimActive = true;
        this.deathAnimIsDeath = isDeath;
        this.deathAnimFrame = 0;
        this.deathAnimTimer = 0;
        this.deathAnimFinished = false;
        this.deathAnimPostTimer = 0;
        this.vx = 0;
        this.vy = 0;
        this.isKnockback = false;
        if (isDeath) {
            this.isDead = true;
            this.isDying = true;
            this.deathTimer = 0;
            // 死亡アニメ中はBGMを無音に
            if (typeof GameEngine !== 'undefined' && typeof GameEngine.stopBgm === 'function') {
                GameEngine.stopBgm();
            }
        } else {
            // 生存時はアニメ再生中〜後も無敵フレームで保護
            this.invincible = true;
            this.invincibleTimer = this.invincibleDuration;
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

        // 最終フレーム静止後の待機
        this.deathAnimPostTimer++;
        if (this.deathAnimIsDeath) {
            // 60F（約1秒）静止してからゲームオーバー遷移
            if (this.deathAnimPostTimer >= 60) {
                if (typeof GameEngine !== 'undefined' && !GameEngine.gameOverPending) {
                    GameEngine.gameOverPending = true;
                    GameEngine.gameOverWaitTimer = 0; // 即ワイプ
                }
            }
        } else {
            // 生存時は少し待ってから通常プレイに復帰（無敵は継続）
            if (this.deathAnimPostTimer >= 20) {
                this.deathAnimActive = false;
                this.deathAnimFinished = false;
                this.deathAnimPostTimer = 0;
            }
        }
    }

    collectItem(itemType) {
        switch (itemType) {
            case 'muteki': // 'star' is legacy
            case 'star':
                this.starPower = true;
                this.starTimer = this.starDuration;
                this.invincible = true;
                this.invincibleTimer = this.starDuration;
                // 無敵BGM再生
                if (typeof GameEngine !== 'undefined') {
                    GameEngine.playBgm('invincible');
                }
                this.playSE('powerup');
                break;
            case 'coin':
                // コイン取得（スコアはgame-engine.js側で加算）
                this.playSE('coin');
                break;
            case 'lifeup':
                if (this.lives < this.maxLives) {
                    this.lives++;
                }
                this.whiteFlashTimer = this.whiteFlashDuration;
                this.playSE('powerup');
                break;
            case 'clear':
                // クリアアイテム取得（カウントはgame-engine.js側で行う）
                this.playSE('keyItem');
                break;
            case 'weapon':
                // 武器アイテム取得 → 武器使用可能に
                this.hasWeapon = true;
                this.whiteFlashTimer = this.whiteFlashDuration;
                this.playSE('powerup');
                break;
            case 'bomb':
                // ボム: 画面上の全敵に1ダメージ＋爆発音はgame-engineで処理
                break;
            case 'key':
                // カギ取得
                this.hasKey = true;
                this.playSE('keyItem');
                break;
        }
    }

    // 変身: 指定テンプレートに切り替え
    transform(newTemplateIdx) {
        const templates = App.projectData?.templates || [];
        const newTemplate = templates[newTemplateIdx];
        if (!newTemplate || newTemplate.type !== 'player') return;

        this.template = newTemplate;
        this.templateIdx = newTemplateIdx;

        // サイズ再計算
        const idleSpriteIdx = newTemplate.sprites?.idle?.frames?.[0];
        const sprite = App.projectData?.sprites?.[idleSpriteIdx];
        const spriteSize = sprite?.size || 1;
        this.width = spriteSize === 2 ? 2.0 : 1.0;
        this.height = spriteSize === 2 ? 2.0 : 1.0;

        // 物理パラメータ
        const speedConfig = newTemplate.config?.speed ?? 5;
        const jumpConfig = newTemplate.config?.jumpPower ?? 8;
        this.moveSpeed = 0.05 + (speedConfig / 10) * 0.1;
        this.jumpPower = -0.16 - (jumpConfig / 20) * 0.24;
        this.bDashEnabled = newTemplate.config?.bDash || false;
        this.dashSpeed = this.moveSpeed;
        this._dashAccel = this.moveSpeed * 0.5 / 30;
        this._dashReleaseTimer = 0;
        this._dashSpeedAtRelease = this.moveSpeed;
        this._airVx = this.moveSpeed;

        // ライフ（新テンプレートのステータスに切り替える）
        const newMaxLives = newTemplate.config?.life ?? 3;
        this.maxLives = newMaxLives;
        this.lives = newMaxLives;

        // 武器（持っていれば維持、新フォームが武器持ちなら付与）
        this.hasWeapon = this.hasWeapon || (newTemplate.config?.weaponFromStart ?? true);

        // その他
        this.shotMaxRange = (newTemplate.config?.shotMaxRange || 0) * 2;
        this.wJumpEnabled = newTemplate.config?.wJump || false;

        // アニメーションリセット
        this.animFrame = 0;
        this.animTimer = 0;
        this.state = 'idle';

        // 変身エフェクト（見た目のみの明滅。この間にシェイプが切り替わる）
        this.transformFlashTimer = this.transformFlashDuration;

        this.playSE('powerup');
    }

    die() {
        this.isDead = true;
        this.isDying = true;
        this.deathTimer = 0;
        this.vy = -0.3;
        this.vx = this.facingRight ? -0.1 : 0.1; // 向きの逆方向
        this.deathRotation = 0;
        // 進行方向と逆方向に回転（右向き→反時計回り、左向き→時計回り）
        this.deathRotationSpeed = this.facingRight ? -0.24 : 0.24;
        this.deathParticles = [];

        // ゲームオーバー待機開始（gameLoopで処理される）
        if (typeof GameEngine !== 'undefined' && !GameEngine.gameOverPending) {
            GameEngine.gameOverPending = true;
            GameEngine.gameOverWaitTimer = 60; // 約1秒待機
        }
    }

    handleHorizontalCollision(engine) {
        PhysicsHandler.handleHorizontalCollision(this, engine, false, {
            onWallHit: () => { this.dashSpeed = this.moveSpeed; }
        });
    }

    handleVerticalCollision(engine) {
        PhysicsHandler.handleVerticalCollision(this, engine, {
            onDamageTile: (tx, ty) => {
                if (typeof engine.damageTile === 'function') {
                    engine.damageTile(tx, ty);
                }
            },
            onJumpReset: () => {
                this.hasDoubleJumped = false;
                this.canDoubleJump = this.wJumpEnabled;
                this.playSE('jump');
            },
            onKnockbackEnd: () => {
                if (this.isKnockback) {
                    this.isKnockback = false;
                    this.vx = 0;
                }
            }
        });
    }

    collidesWith(other) {
        return this.x < other.x + other.width &&
            this.x + this.width > other.x &&
            this.y < other.y + other.height &&
            this.y + this.height > other.y;
    }

    render(ctx, tileSize, camera) {
        // デッドアニメ再生中：deathスプライトを位置固定で表示
        if (this.deathAnimActive) {
            this._renderDeathAnim(ctx, tileSize, camera);
            return;
        }
        // 死亡中：回転しながら落下するスプライトを表示
        if (this.isDead && this.isDying) {
            const hitboxCenterX = this.x + this.width / 2;
            const hitboxBottom = this.y + this.height;
            const frames = this.template?.sprites?.idle?.frames || [];
            const spriteIdx = frames[0];
            const sprite = App.projectData.sprites[spriteIdx];
            if (sprite) {
                const palette = App.nesPalette;
                const spriteSize = sprite.size || 1;
                const dimension = spriteSize === 2 ? 32 : 16;
                const tileCount = spriteSize === 2 ? 2 : 1;
                const renderSize = tileSize * tileCount;
                const pixelSize = renderSize / dimension;

                const spriteDrawX = Math.floor((hitboxCenterX - tileCount / 2 - camera.x) * tileSize);
                const spriteDrawY = Math.floor((hitboxBottom - tileCount - camera.y) * tileSize);
                const centerX = spriteDrawX + renderSize / 2;
                const centerY = spriteDrawY + renderSize / 2;

                if (!Player._deathCanvas) {
                    Player._deathCanvas = document.createElement('canvas');
                }
                const off = Player._deathCanvas;
                if (off.width !== dimension || off.height !== dimension) {
                    off.width = dimension;
                    off.height = dimension;
                }
                const offCtx = off.getContext('2d');
                offCtx.clearRect(0, 0, dimension, dimension);
                for (let y = 0; y < dimension; y++) {
                    for (let x = 0; x < dimension; x++) {
                        const colorIndex = sprite.data[y]?.[x];
                        if (colorIndex >= 0) {
                            offCtx.fillStyle = palette[colorIndex];
                            offCtx.fillRect(x, y, 1, 1);
                        }
                    }
                }

                ctx.save();
                ctx.imageSmoothingEnabled = false;
                ctx.translate(centerX, centerY);
                ctx.rotate(this.deathRotation);
                if (!this.facingRight) ctx.scale(-1, 1);
                ctx.drawImage(off, -renderSize / 2, -renderSize / 2, renderSize, renderSize);
                ctx.restore();
            }
            return;
        } else if (this.isDead) {
            this.renderDeathParticles(ctx, tileSize, camera);
            return;
        }

        if (!this.template) return;

        // 無敵中は点滅
        if (this.invincible && !this.starPower && Math.floor(this.invincibleTimer / 4) % 2 === 0) {
            return;
        }

        // 変身エフェクト: 無敵時と同じ明滅（見た目のみ）
        if (this.transformFlashTimer > 0 && Math.floor(this.transformFlashTimer / 4) % 2 === 0) {
            return;
        }

        // 当たり判定の中心座標（下端基準）
        const hitboxCenterX = this.x + this.width / 2;
        const hitboxBottom = this.y + this.height;

        const spriteSlot = this.getSpriteSlot();
        const frames = this.template?.sprites?.[spriteSlot]?.frames || this.template?.sprites?.idle?.frames || [];
        const spriteIdx = frames[this.animFrame] ?? frames[0];
        const sprite = App.projectData.sprites[spriteIdx];

        if (sprite) {
            ctx.save();
            const palette = App.nesPalette;
            // スプライトサイズを判定
            const spriteSize = sprite.size || 1;
            const dimension = spriteSize === 2 ? 32 : 16;
            const tileCount = spriteSize === 2 ? 2 : 1;
            const renderSize = tileSize * tileCount;
            const pixelSize = renderSize / dimension;

            // スプライトを当たり判定に対して下端寄せ＆横軸中央寄せで描画
            const spriteDrawX = Math.floor((hitboxCenterX - tileCount / 2 - camera.x) * tileSize);
            const spriteDrawY = Math.floor((hitboxBottom - tileCount - camera.y) * tileSize);

            // 左向きの場合は反転描画
            const flipX = !this.facingRight;

            // スターパワー中: 4色サイクル＋1フレームだけ通常スプライトを挿入
            const starColors = ['#FF6B6B', '#FFFF6B', '#6BFF6B', '#6BFFFF'];
            const starPhase = this.starPower ? Math.floor(this.starTimer) % 5 : -1;

            // ライフアップ/武器取得: 可視ピクセルを1回だけ白く点灯（見た目のみ）
            const whiteFlash = this.whiteFlashTimer > 0;

            for (let y = 0; y < dimension; y++) {
                for (let x = 0; x < dimension; x++) {
                    const colorIndex = sprite.data[y]?.[x];
                    if (colorIndex >= 0) {
                        // starPhase 4 のときだけ元スプライト色、それ以外は単色サイクル
                        const color = whiteFlash
                            ? '#FFFFFF'
                            : (starPhase >= 0 && starPhase < 4)
                            ? starColors[starPhase]
                            : palette[colorIndex];
                        ctx.fillStyle = color;
                        const drawX = flipX ? spriteDrawX + (dimension - 1 - x) * pixelSize : spriteDrawX + x * pixelSize;
                        ctx.fillRect(drawX, spriteDrawY + y * pixelSize, pixelSize, pixelSize);
                    }
                }
            }

            ctx.restore();
        }
    }

    _renderDeathAnim(ctx, tileSize, camera) {
        if (!this.template) return;
        const spr = this.template?.sprites?.death;
        const frames = spr?.frames || [];
        if (frames.length === 0) return;
        const spriteIdx = frames[this.deathAnimFrame] ?? frames[0];
        const sprite = App.projectData.sprites[spriteIdx];
        if (!sprite) return;

        const palette = App.nesPalette;
        const spriteSize = sprite.size || 1;
        const dimension = spriteSize === 2 ? 32 : 16;
        const tileCount = spriteSize === 2 ? 2 : 1;
        const renderSize = tileSize * tileCount;
        const pixelSize = renderSize / dimension;

        const hitboxCenterX = this.x + this.width / 2;
        const hitboxBottom = this.y + this.height;
        const spriteDrawX = Math.floor((hitboxCenterX - tileCount / 2 - camera.x) * tileSize);
        const spriteDrawY = Math.floor((hitboxBottom - tileCount - camera.y) * tileSize);
        const flipX = !this.facingRight;

        ctx.save();
        for (let y = 0; y < dimension; y++) {
            for (let x = 0; x < dimension; x++) {
                const colorIndex = sprite.data[y]?.[x];
                if (colorIndex >= 0) {
                    ctx.fillStyle = palette[colorIndex];
                    const drawX = flipX ? spriteDrawX + (dimension - 1 - x) * pixelSize : spriteDrawX + x * pixelSize;
                    ctx.fillRect(drawX, spriteDrawY + y * pixelSize, pixelSize, pixelSize);
                }
            }
        }
        ctx.restore();
    }

    renderDeathParticles(ctx, tileSize, camera) {
        const pixelSize = tileSize / 16;
        this.deathParticles.forEach(p => {
            const screenX = (p.x - camera.x) * tileSize;
            const screenY = (p.y - camera.y) * tileSize;
            const size = (p.size || 1) * pixelSize;
            ctx.fillStyle = p.color;
            ctx.fillRect(screenX, screenY, size, size);
        });
    }

    // 喜びジャンプ開始（クリア演出用）
    startJoyJump() {
        this.joyJumpActive = true;
        this.joyJumpStartY = this.y;
        this.vy = this.jumpPower * 0.6; // 低めのジャンプ
        this.facingRight = true; // 正面向き（右向き）
        this.vx = 0; // 移動停止
        this.state = 'jump';
    }

    // 喜びジャンプ更新（重力のみ、衝突なし）
    updateJoyJump() {
        if (!this.joyJumpActive) return;

        // 重力
        this.vy += this.gravity;
        if (this.vy > this.maxFallSpeed) {
            this.vy = this.maxFallSpeed;
        }

        this.y += this.vy;

        // 開始位置まで落ちたら再ジャンプ（ループ）
        if (this.y >= this.joyJumpStartY && this.vy > 0) {
            this.y = this.joyJumpStartY;
            this.vy = this.jumpPower * 0.6;
        }

        // アニメーション
        this.animTimer++;
        const interval = 6;
        if (this.animTimer >= interval) {
            this.animTimer = 0;
            const frames = this.template?.sprites?.jump?.frames || this.template?.sprites?.idle?.frames || [];
            if (frames.length > 0) {
                this.animFrame = (this.animFrame + 1) % frames.length;
            }
        }
    }
}
