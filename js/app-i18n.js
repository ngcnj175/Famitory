/**
 * PixelGameKit - 国際化 (i18n) システム
 */

const AppI18N = {
    currentLang: 'JPN',

    I18N: {
        // ---- ヘッダーツールバー ----
        'U001': { JPN: '新規',      ENG: 'New' },
        'U002': { JPN: 'NEW',       ENG: 'NEW' },
        'U003': { JPN: '読み込み',  ENG: 'Open' },
        'U004': { JPN: 'OPEN',      ENG: 'OPEN' },
        'U005': { JPN: '保存',      ENG: 'Save' },
        'U006': { JPN: 'SAVE',      ENG: 'SAVE' },
        'U007': { JPN: '共有',      ENG: 'Share' },
        'U008': { JPN: 'SHARE',     ENG: 'SHARE' },
        'U009': { JPN: 'プレイ',    ENG: 'Play' },
        'U010': { JPN: 'PLAY',      ENG: 'PLAY' },
        'U011': { JPN: 'ピクセル',  ENG: 'Pixel' },
        'U012': { JPN: 'PIXEL',     ENG: 'PIXEL' },
        'U013': { JPN: 'ステージ',  ENG: 'Stage' },
        'U014': { JPN: 'STAGE',     ENG: 'STAGE' },
        'U015': { JPN: 'サウンド',  ENG: 'Sound' },
        'U016': { JPN: 'BGM',       ENG: 'BGM' },
        // ---- ゲーム設定パネル ----
        'U040': { JPN: 'ゲーム設定',    ENG: 'Game Settings' },
        'U043': { JPN: 'クリエイター',    ENG: 'Creator' },
        'U044': { JPN: 'エディットキー',  ENG: 'Edit Key' },
        'U045': { JPN: 'ステージサイズ',  ENG: 'Stage Size' },
        'U046': { JPN: '縦',              ENG: 'H' },
        'U049': { JPN: '横',              ENG: 'W' },
        'U050': { JPN: '背景色',          ENG: 'BG Color' },
        'U051': { JPN: 'なし',           ENG: 'None' },
        'U056': { JPN: '基本ルール',      ENG: 'Base Rule' },
        'U058': { JPN: '敵ぜんめつ',      ENG: 'Defeat Enemies' },
        'U060': { JPN: 'サバイバル',      ENG: 'Survival' },
        'U061': { JPN: '制限時間',        ENG: 'Time Limit' },
        'U062': { JPN: '分',              ENG: 'min' },
        'U063': { JPN: '秒',              ENG: 'sec' },
        'U064': { JPN: 'スコア表示',      ENG: 'Show Score' },
        'U293': { JPN: 'サバイバル時間',  ENG: 'Survival Time' },
        'U294': { JPN: '制限時間',        ENG: 'Time Limit' },
        'U065': { JPN: '設定を保存',      ENG: 'Save Settings' },
        'U394': { JPN: 'サバイバルモードでは制限時間を設定してください', ENG: 'Please set a time limit for Survival mode' },
        // ---- リザルト画面 ----
        'U020': { JPN: 'いいね！',             ENG: 'Like!' },
        'U397': { JPN: 'STAGE CLEAR!',        ENG: 'STAGE CLEAR!' },
        'U398': { JPN: 'GAME OVER',           ENG: 'GAME OVER' },
        'U398T': { JPN: 'TIME OVER',          ENG: 'TIME OVER' },
        'U449': { JPN: 'PUSH START',          ENG: 'PUSH START' },
        'U450': { JPN: 'PAUSE',               ENG: 'PAUSE' },
        'U451': { JPN: 'Bダッシュ',           ENG: 'B-Dash' },
        // ---- 共有ダイアログ ----
        'U140': { JPN: 'ゲームを共有',         ENG: 'Share Game' },
        'U141': { JPN: 'リミックスOK',         ENG: 'Allow Remix' },
        'U142': { JPN: '公開中',              ENG: 'Published' },
        'U143': { JPN: '✓ コピーしました',     ENG: '✓ Copied' },
        'U144': { JPN: 'データを移動',         ENG: 'Transfer Data' },
        'U401': { JPN: 'エクスポート',         ENG: 'Export' },
        'U402': { JPN: 'インポート',           ENG: 'Import' },
        // ---- プロジェクトリストモーダル ----
        'U145': { JPN: 'もどる',              ENG: 'Back' },
        'U146': { JPN: 'ゲームをひらく',       ENG: 'Open Game' },
        'U147': { JPN: 'ひらく',              ENG: 'Open' },
        'U148': { JPN: 'けす',               ENG: 'Delete' },
        'U149': { JPN: 'やめる',              ENG: 'Cancel' },
        'U370': { JPN: 'セーブデータなし',     ENG: 'No save data' },
        // ---- 新規作成モーダル ----
        'U150': { JPN: '新しくゲームをつくる', ENG: 'Create New Game' },
        'U403': { JPN: 'ゲームタイトル',       ENG: 'Game Title' },
        'U151': { JPN: 'つくる',              ENG: 'Create' },
        'U404': { JPN: 'リミックスをはじめる',  ENG: 'Start Remix' },
        'U405': { JPN: 'はじめる',            ENG: 'Start' },
        // ---- セーブ/トースト ----
        'U167': { JPN: 'セーブしました',       ENG: 'Saved!' },
        'U172': { JPN: 'セーブ',              ENG: 'Save' },
        'U170': { JPN: 'なまえをつけてセーブ', ENG: 'Save As' },
        // ---- カラープリセット ----
        'U152': { JPN: 'カラープリセット',     ENG: 'Color Preset' },
        'U153': { JPN: 'ファミトリー',         ENG: 'Famitory' },
        'U155': { JPN: 'パステル',            ENG: 'Pastel' },
        'U157': { JPN: 'ファミコン',           ENG: 'Famicom' },
        'U159': { JPN: 'ゲームボーイ',         ENG: 'Game Boy' },
        'U161': { JPN: 'モノクロ',            ENG: 'Mono' },
        'U163': { JPN: 'ついか',              ENG: 'Add' },
        'U164': { JPN: 'おきかえ',            ENG: 'Replace' },
        'U165': { JPN: 'とじる',              ENG: 'Close' },
        // ---- 数値入力モーダル ----
        'U166': { JPN: '値を入力を',          ENG: 'Enter Value' },
        // ---- エディットキーモーダル ----
        'U174': { JPN: 'このゲームを編集するには\nエディットキーが必要です', ENG: 'An edit key is required\nto edit this game.' },
        'U175': { JPN: '8桁のキー',       ENG: '8-digit key' },
        'U176': { JPN: '認証',               ENG: 'Verify' },
        'U179': { JPN: 'キャンセル',          ENG: 'Cancel' },
        'U444': { JPN: 'キーが一致しません',    ENG: 'Key mismatch' },
        // ---- BGMエディタ（ソング制御） ----
        'U078': { JPN: 'BGM名変更',         ENG: 'Rename BGM' },
        'U080': { JPN: 'コピー＆ペースト',     ENG: 'Copy & Paste' },
        'U081': { JPN: 'トラック',            ENG: 'Track' },
        'U082': { JPN: 'コピー範囲',          ENG: 'Copy Range' },
        'U084': { JPN: 'ペースト先',          ENG: 'Paste At' },
        'U085': { JPN: '実行',               ENG: 'Execute' },
        // ---- スプライト選択ポップアップ ----
        'U069': { JPN: 'ピクセルを選択',       ENG: 'Select Pixel' },
        'U071': { JPN: '完了',               ENG: 'Done' },
        // ---- 属性選択ポップアップ ----
        'U072': { JPN: 'タイプを選択',         ENG: 'Select Type' },
        'U073': { JPN: 'プレイヤー',          ENG: 'Player' },
        'U074': { JPN: 'てき',               ENG: 'Enemy' },
        'U075': { JPN: 'ブロック・背景',       ENG: 'Block/BG' },
        'U076': { JPN: 'アイテム',            ENG: 'Item' },
        // ---- 公開確認ダイアログ ----
        'U168': { JPN: 'この作品を公開しますか？',    ENG: 'Publish this game?' },
        'U169': { JPN: 'はい',               ENG: 'Yes' },
        // ---- BGM設定 ----
        'U413': { JPN: 'ステージ',            ENG: 'Stage' },
        'U414': { JPN: '無敵',               ENG: 'Invincible' },
        'U415': { JPN: 'クリア',              ENG: 'Win' },
        'U416': { JPN: 'ゲームオーバー',       ENG: 'Game Over' },
        'U417': { JPN: 'ボス',               ENG: 'Boss' },
        'U418': { JPN: 'なし',               ENG: 'None' },
        'U419': { JPN: 'コピー',              ENG: 'Copy' },
        'U420': { JPN: 'URLをコピー',         ENG: 'Copy URL' },
        'U421': { JPN: 'Xに投稿',             ENG: 'Post on X' },
        'U422': { JPN: 'Discordに投稿',       ENG: 'Post on Discord' },
        'U423': { JPN: 'はじめから使える',    ENG: 'Available from start' },
        'U424': { JPN: 'てきの動き',          ENG: 'Move Type' },
        'U425': { JPN: 'ドロップ',            ENG: 'Drop Item' },
        'U426': { JPN: 'ギミック',            ENG: 'Gimmick' },
        'U427': { JPN: '種類',               ENG: 'Type' },

        // ---- タイル設定パネル (Stage Editor) ----
        'U193': { JPN: 'プレイヤー',          ENG: 'Player' },
        'U194': { JPN: 'てき',               ENG: 'Enemy' },
        'U195': { JPN: 'ブロック・背景',       ENG: 'Block/BG' },
        'U196': { JPN: 'アイテム',            ENG: 'Item' },
        'U197': { JPN: 'ゴール',              ENG: 'Goal' },
        'U198': { JPN: '基本',               ENG: 'Base' },
        'U199': { JPN: '歩き',               ENG: 'Walk' },
        'U200': { JPN: 'のぼる',             ENG: 'Climb' },
        'U201': { JPN: 'ジャンプ',            ENG: 'Jump' },
        'U202': { JPN: '攻撃',               ENG: 'Attack' },
        'U203': { JPN: '基本',               ENG: 'Base' },
        'U204': { JPN: 'ライフ',             ENG: 'Life' },
        'U205': { JPN: '変身\nアイテム',        ENG: 'Morph Item' },
        'U206': { JPN: '能力',               ENG: 'Abilities' },
        'U207': { JPN: '足の速さ',            ENG: 'Move Speed' },
        'U208': { JPN: 'ジャンプ力',          ENG: 'Jump Power' },
        'U209': { JPN: '2段ジャンプ',         ENG: 'Double Jump' },
        'U210': { JPN: 'ライフ数',            ENG: 'Life Count' },
        'U211': { JPN: '特性',               ENG: 'Traits' },
        'U212': { JPN: 'うろうろ',            ENG: 'Wander' },
        'U455': { JPN: 'ジグザグ',            ENG: 'Zigzag' },
        'U456': { JPN: '巣穴',               ENG: 'Spawner' },
        'U457': { JPN: 'てき',               ENG: 'Enemy' },
        'U458': { JPN: '頻度',               ENG: 'Frequency' },
        'U459': { JPN: '上昇',               ENG: 'Rise' },
        'U460': { JPN: '効果音',             ENG: 'Sound Effects' },
        'U461': { JPN: '敵撃破',             ENG: 'Enemy Defeat' },
        'U462': { JPN: 'アイテム取得',       ENG: 'Item Get' },
        'U463': { JPN: 'コイン',             ENG: 'Coin' },
        'U464': { JPN: 'パワーアップ',       ENG: 'Power Up' },
        'U465': { JPN: 'キーアイテム',       ENG: 'Key Item' },
        'U466': { JPN: '環境',               ENG: 'Environment' },
        'U467': { JPN: 'ブロック破壊',       ENG: 'Block Break' },
        'U468': { JPN: '扉解錠',             ENG: 'Door Unlock' },
        'U469': { JPN: '爆発',               ENG: 'Explosion' },
        'U470': { JPN: 'アニメーション',      ENG: 'Animation' },
        'U471': { JPN: '設定',               ENG: 'Settings' },
        'U472': { JPN: '基本設定',           ENG: 'Basics' },
        'U213': { JPN: '動かない',            ENG: 'Static' },
        'U214': { JPN: 'ぴょんぴょん',        ENG: 'Hop' },
        'U215': { JPN: 'うろぴょん',          ENG: 'Wander+Hop' },
        'U216': { JPN: '追いかけてくる',      ENG: 'Chase' },
        'U217': { JPN: 'とっしん',            ENG: 'Rush' },
        'U218': { JPN: '空中',               ENG: 'Aerial' },
        'U448': { JPN: 'はりつき',            ENG: 'Cling' },
        'U219': { JPN: 'ボスてき',            ENG: 'Boss Enemy' },
        'U220': { JPN: 'なし',               ENG: 'None' },
        'U221': { JPN: 'コイン',             ENG: 'Coin' },
        'U222': { JPN: 'むてき',             ENG: 'Invincible' },
        'U223': { JPN: 'ライフアップ',        ENG: 'Life Up' },
        'U224': { JPN: 'クリア',             ENG: 'Clear' },
        'U225': { JPN: '武器',               ENG: 'Weapon' },
        'U226': { JPN: 'ボム',               ENG: 'Bomb' },
        'U227': { JPN: 'メッセージ',          ENG: 'Message' },
        'U228': { JPN: '武器',               ENG: 'Weapon' },
        'U229': { JPN: '近接',               ENG: 'Melee' },
        'U230': { JPN: 'ストレート',          ENG: 'Straight' },
        'U231': { JPN: '山なり',             ENG: 'Arc' },
        'U232': { JPN: '落下',                ENG: 'Drop Down' },
        'U233': { JPN: '拡散',               ENG: 'Spread' },
        'U234': { JPN: 'ブーメラン',          ENG: 'Boomerang' },
        'U235': { JPN: 'ピンボール',          ENG: 'Pinball' },
        'U236': { JPN: '回転',               ENG: 'Rotate' },
        'U237': { JPN: '速度',               ENG: 'Speed' },
        'U238': { JPN: '連射',               ENG: 'Rapid Fire' },
        'U239': { JPN: '届く距離',            ENG: 'Range' },
        'U240': { JPN: '効果音',             ENG: 'Sound FX' },
        'U241': { JPN: 'ジャンプ音',          ENG: 'Jump SFX' },
        'U242': { JPN: '攻撃音',             ENG: 'Attack SFX' },
        'U243': { JPN: 'ダメージ音',          ENG: 'Damage SFX' },
        'U244': { JPN: 'ゲット音',            ENG: 'Get SFX' },
        'U245': { JPN: '横移動',             ENG: 'Horizontal' },
        'U246': { JPN: '縦移動',             ENG: 'Vertical' },
        'U247': { JPN: '落下',               ENG: 'Fall' },
        'U248': { JPN: 'はしご',             ENG: 'Ladder' },
        'U249': { JPN: 'スプリング',          ENG: 'Spring' },
        'U250': { JPN: 'とびら',             ENG: 'Door' },
        'U605': { JPN: 'トゲ',               ENG: 'Spikes' },
        'U606': { JPN: '看板',               ENG: 'Sign' },
        'U607': { JPN: '1回のみ',            ENG: 'Once Only' },
        'U251': { JPN: 'はねる力',            ENG: 'Spring Power' },
        'U252': { JPN: 'キャラクターが通れる',  ENG: 'Character can pass' },
        'U253': { JPN: '耐久性',             ENG: 'Durability' },
        'U254': { JPN: 'カギ',               ENG: 'Key' },
        'U255': { JPN: '最大30字（漢字不可）', ENG: 'Max 60 chars (no Kanji)' },
        'U256': { JPN: 'ジャンプ_01',         ENG: 'Jump_01' },
        'U257': { JPN: 'ジャンプ_02',         ENG: 'Jump_02' },
        'U258': { JPN: 'ジャンプ_03',         ENG: 'Jump_03' },
        'U259': { JPN: 'ジャンプ_04',         ENG: 'Jump_04' },
        'U260': { JPN: 'ジャンプ_05',         ENG: 'Jump_05' },
        'U583': { JPN: 'ジャンプ_06',         ENG: 'Jump_06' },
        'U261': { JPN: '攻撃_01',            ENG: 'Attack_01' },
        'U262': { JPN: '攻撃_02',            ENG: 'Attack_02' },
        'U263': { JPN: '攻撃_03',            ENG: 'Attack_03' },
        'U264': { JPN: '攻撃_04',            ENG: 'Attack_04' },
        'U265': { JPN: '攻撃_05',            ENG: 'Attack_05' },
        'U266': { JPN: 'ダメージ_01',         ENG: 'Damage_01' },
        'U267': { JPN: 'ダメージ_02',         ENG: 'Damage_02' },
        'U268': { JPN: 'ダメージ_03',         ENG: 'Damage_03' },
        'U269': { JPN: 'ダメージ_04',         ENG: 'Damage_04' },
        'U270': { JPN: 'ダメージ_05',         ENG: 'Damage_05' },
        'U271': { JPN: 'ゲット_01',           ENG: 'Get_01' },
        'U272': { JPN: 'ゲット_02',           ENG: 'Get_02' },
        'U273': { JPN: 'ゲット_03',           ENG: 'Get_03' },
        'U274': { JPN: 'ゲット_04',           ENG: 'Get_04' },
        'U275': { JPN: 'ゲット_05',           ENG: 'Get_05' },
        'U276': { JPN: 'ポーズ',               ENG: 'Pause' },
        'U280': { JPN: '爆発_01',              ENG: 'Explosion_01' },
        'U281': { JPN: 'ダメージ',            ENG: 'Damage' },
        'U282': { JPN: 'ゲット',              ENG: 'Get' },
        'U285': { JPN: 'ピクセルを登録してください', ENG: 'Please register a pixel' },
        'U286': { JPN: '複製',               ENG: 'Duplicate' },
        'U287': { JPN: '削除',               ENG: 'Delete' },
        'U288': { JPN: 'キャンセル',          ENG: 'Cancel' },
        'U177': { JPN: '複製',               ENG: 'Duplicate' },
        'U178': { JPN: '削除',               ENG: 'Delete' },
        'U179': { JPN: 'キャンセル',          ENG: 'Cancel' },
        'U180': { JPN: 'プリセットを選択してください', ENG: 'Please select a preset' },
        'U181': { JPN: '現在のパレットをおきかえますか？\nピクセルの色が変わる可能性があります。', ENG: 'Replace the current palette?\nPixel colors may change.' },
        'U183': { JPN: '最低1色は必要です',    ENG: 'At least 1 color is required' },
        'U185': { JPN: '縮小すると細かい情報が失われます。続行しますか？', ENG: 'Shrinking may lose detail. Continue?' },
        'U186': { JPN: 'これ以上削除できません', ENG: 'Cannot delete any more' },
        'U182': { JPN: '色はこれ以上追加できません（最大64色）', ENG: 'Cannot add more colors (max 64)' },
        'U184': { JPN: 'スプライトはこれ以上追加できません（最大256個）', ENG: 'Cannot add more sprites (max 256)' },
        'U189': { JPN: 'タイルはこれ以上追加できません（最大128個）', ENG: 'Cannot add more tiles (max 128)' },
        'U428': { JPN: '軌道',               ENG: 'Trajectory' },
        'U430': { JPN: 'カラー編集',         ENG: 'Color Edit' },
        'U431': { JPN: '現在',               ENG: 'Current' },
        'U432': { JPN: '編集中',             ENG: 'Editing' },
        'U433': { JPN: 'よく使う色',         ENG: 'Recent Colors' },
        'U452': { JPN: 'カラーパレット',     ENG: 'Color Palette' },
        'U434': { JPN: 'はい',               ENG: 'Yes' },
        'U435': { JPN: 'いいえ',             ENG: 'No' },
        'U306': { JPN: '閉じる',             ENG: 'Close' },
        'U436': { JPN: 'エディットキーをコピーしました', ENG: 'Edit key copied' },
        'U295': { JPN: '音色を選択',         ENG: 'Select Tone' },
        'U296': { JPN: 'ノーマル',              ENG: 'Normal' },
        'U297': { JPN: 'ノーマル（短音）',       ENG: 'Normal (Short)' },
        'U298': { JPN: 'ノーマル（フェードイン）', ENG: 'Normal (Fade In)' },
        'U299': { JPN: 'ビビッド',              ENG: 'Vivid' },
        'U300': { JPN: 'ビビッド（短音）',       ENG: 'Vivid (Short)' },
        'U301': { JPN: 'ビビッド（フェードイン）', ENG: 'Vivid (Fade In)' },
        'U302': { JPN: '高速トレモロ',          ENG: 'Fast Tremolo' },
        'U532': { JPN: 'ノーマル（スライド）',    ENG: 'Normal (Slide)' },
        'U533': { JPN: 'ビビッド（スライド）',    ENG: 'Vivid (Slide)' },
        'U303': { JPN: 'ソフト',               ENG: 'Soft' },
        'U304': { JPN: 'ハード',               ENG: 'Hard' },
        'U305': { JPN: 'キック',               ENG: 'Kick' },
        'U399': { JPN: 'ノイズ',               ENG: 'Noise' },
        'U400': { JPN: 'ドラム',               ENG: 'Drum' },
        'U187': { JPN: 'このピクセルを削除しますか？\n（使用されている箇所は削除されます）', ENG: 'Delete this pixel?\n(All usages will be removed.)' },
        'U188': { JPN: 'ピクセルをクリアしますか？', ENG: 'Clear this pixel?' },
        'U317': { JPN: 'クリップボードが空です',   ENG: 'Clipboard is empty' },
        'U363': { JPN: '「${name}」を開きました',       ENG: 'Opened "${name}"' },
        'U365': { JPN: '「${importName}」としてインポートしました。\n今すぐ開きますか？', ENG: 'Imported as "${importName}".\nOpen now?' },
        'U366': { JPN: 'インポートしました。「開く」メニューから選択できます。', ENG: 'Imported. You can open it from the "Open" menu.' },
        'U368': { JPN: 'そのなまえは すでに つかわれています', ENG: 'That name is already in use' },
        'U369': { JPN: 'あたらしいゲームを つくりました', ENG: 'New game created!' },
        'U354': { JPN: '編集モードに切り替わりました',     ENG: 'Switched to Edit Mode' },
        'U373': { JPN: 'この作品を公開しますか？',    ENG: 'Publish this game?' },
        'U374': { JPN: '公開中の作品を更新しますか？', ENG: 'Update the published game?' },
        'U375': { JPN: 'URLが発行され、だれでもプレイできるようになります', ENG: 'A URL will be generated so anyone can play' },
        'U376': { JPN: '現在の内容で上書き保存されます', ENG: 'The current content will be overwritten' },
        'U437': { JPN: 'スコアをシェアする',    ENG: 'Share Score' },
        'U438': { JPN: 'コンティニュー',        ENG: 'Continue' },
        'U439': { JPN: 'リミックスする',  ENG: 'Remix' },
        'U441': { JPN: 'スコアを共有',    ENG: 'Share Score' },
        'U442': { JPN: 'もどる',          ENG: 'Back' },
        'U443': { JPN: '✓ コピーしました', ENG: '✓ Copied' },
        'U445': { JPN: 'メッセージ',      ENG: 'Message' },
        'U307': { JPN: 'これ以上削除できません', ENG: 'Cannot delete anymore' },
        'U313': { JPN: '「${songName}」を削除しますか？', ENG: 'Delete "${songName}"?' },
        'U308': { JPN: 'このBGMを削除しますか？', ENG: 'Delete this BGM?' },
        'U314': { JPN: 'Tr${trackNum}の全ノートを削除しますか？', ENG: 'Delete all notes in Tr${trackNum}?' },
        'U317': { JPN: 'クリップボードが空です',   ENG: 'Clipboard is empty' },
        'U322': { JPN: 'トラックを選択してください', ENG: 'Please select a track' },
        'U331': { JPN: 'コピー範囲を正しく設定してください', ENG: 'Please set the copy range correctly' },
        // ---- 言語切り替え ----
        'U446': { JPN: '言語を日本語に変更しました', ENG: 'Language set to Japanese' },
        'U447': { JPN: 'Language set to English', ENG: 'Language set to English' },
        // ---- BGMエディタ ミュート ----
        'U520': { JPN: 'ミュート', ENG: 'Mute' },
        // ---- 共有テキスト（トースト） ----
        'U377': { JPN: '処理中です…少しお待ちください', ENG: 'Processing… Please wait' },
        'U378': { JPN: 'クラウド接続がありません', ENG: 'No cloud connection' },
        'U379': { JPN: '保存に失敗しました', ENG: 'Save failed' },
        'U380': { JPN: '公開しました', ENG: 'Published!' },
        'U381': { JPN: '更新しました', ENG: 'Updated!' },
        'U382': { JPN: '保存でエラーが発生しました', ENG: 'An error occurred while saving' },
        'U383': { JPN: 'URLを コピーしました', ENG: 'Copied URL' },
        'U384': { JPN: 'コピーに失敗しました', ENG: 'Copy failed' },
        'U388': { JPN: 'Discord用に コピーしました', ENG: 'Copied for Discord' },
        // ---- 共有投稿テキスト（X用。ハッシュタグ付き） ----
        'U386': { JPN: '{gameName} を作りました！\nブラウザですぐ遊べます👇\n{url}\n\n#{hashTag} #Famitory #indiegame #pixelart', ENG: 'I made a game called "{gameName}"!\nPlay it in your browser👇\n{url}\n\n#{hashTag} #Famitory #indiegame #pixelart' },
        // ---- 共有投稿テキスト（Discord用。ハッシュタグなし、URL自動プレビュー前提） ----
        'U386D': { JPN: '{gameName} を作りました！\nブラウザですぐ遊べます。\n{url}', ENG: 'I made a game called "{gameName}"!\nPlay it right in your browser.\n{url}' },
        'U391': { JPN: 'FAMITORYでゲームを作ったよ！🎮\nプレイしてみてね！', ENG: 'I made a game on FAMITORY! 🎮\nGive it a try!' },
        'U392': { JPN: '共有URL生成中...', ENG: 'Generating share URL...' },
        'U393': { JPN: 'エラー：保存に失敗しました', ENG: 'Error: Save failed' },
        // ---- スコア共有テキスト（X用。ハッシュタグ付き） ----
        'U453': { JPN: '{gameName} クリア！\nScore: {score}\nブラウザですぐ遊べます👇\n{url}\n\n#{hashTag} #Famitory #indiegame #pixelart', ENG: 'Cleared {gameName}!\nScore: {score}\nPlay it now👇\n{url}\n\n#{hashTag} #Famitory #indiegame #pixelart' },
        'U454': { JPN: '{gameName} GAME OVER\nScore: {score}\nくやしい…やってみて👇\n{url}\n\n#{hashTag} #Famitory #indiegame #pixelart', ENG: '{gameName} — GAME OVER\nScore: {score}\nSo close... give it a try👇\n{url}\n\n#{hashTag} #Famitory #indiegame #pixelart' },
        // ---- スコア共有テキスト（Discord用。ハッシュタグなし） ----
        'U453D': { JPN: '{gameName} クリア！ Score: {score}\n{url}', ENG: 'Cleared {gameName}! Score: {score}\n{url}' },
        'U454D': { JPN: '{gameName} GAME OVER / Score: {score}\nくやしい…やってみて！\n{url}', ENG: '{gameName} — GAME OVER / Score: {score}\nSo close... give it a try!\n{url}' },

        // ---- ARCADE ----
        'U501': { JPN: 'コメント',                 ENG: 'Comment' },
        'U502': { JPN: 'サムネイル',               ENG: 'Thumbnail' },
        'U503': { JPN: 'サムネイル未設定',         ENG: 'No thumbnail' },
        'U504': { JPN: 'プレイ画面から取得',       ENG: 'Capture from Play' },
        'U506': { JPN: 'クリア',                   ENG: 'Clear' },
        'U507': { JPN: 'まずゲームを一度プレイしてください', ENG: 'Please play the game once first' },
        'U508': { JPN: 'ARCADEに登録しない',       ENG: 'Do not register to ARCADE' },
        'U509': { JPN: 'ARCADE',                   ENG: 'ARCADE' },
        'U510': { JPN: 'タイトル・作者・コメントで検索', ENG: 'Search title / creator / comment' },
        'U511': { JPN: '更新',                     ENG: 'Refresh' },
        'U512': { JPN: '並び順',                   ENG: 'Sort' },
        'U513': { JPN: 'いいね数',                 ENG: 'Likes' },
        'U514': { JPN: '新着',                     ENG: 'Newest' },
        'U515': { JPN: '更新順',                   ENG: 'Updated' },
        'U516': { JPN: '作品がありません',         ENG: 'No games' },
        'U517': { JPN: '読み込み中…',              ENG: 'Loading…' },
        'U518': { JPN: 'プレビュー',               ENG: 'Preview' },
        'U519': { JPN: 'タイルモード',             ENG: 'Tile Mode' },
        'U520': { JPN: 'ゲームタイトル',           ENG: 'Game Title' },
        'U521': { JPN: 'クリエイター',             ENG: 'Creator' },
        'U522': { JPN: 'エディットキー',           ENG: 'Edit Key' },
        'U523': { JPN: 'フレーム',                 ENG: 'Frame' },
        'U524': { JPN: '非公開にする',             ENG: 'Unpublish' },
        'U525': { JPN: '非公開にしますか？',       ENG: 'Unpublish this game?' },
        'U526': { JPN: 'だれもアクセスできなくなります。\n再公開するといつでも同じURLに戻せます。', ENG: 'The game will become inaccessible to everyone.\nYou can republish it any time at the same URL.' },
        'U527': { JPN: '非公開にしました',         ENG: 'Unpublished' },
        'U528': { JPN: '非公開化に失敗しました',   ENG: 'Failed to unpublish' },
        'U529': { JPN: 'このキーはゲームの編集・公開に必要です。忘れずに控えておいてください。', ENG: 'This key is required to edit or publish this game. Please save it.' },
        'U531': { JPN: 'このキーは、ゲームを編集したり\n公開を取り消すときに必要です。\n\nSHARE画面からも確認できるので\n忘れずに控えておいてください。', ENG: 'This key is required to edit this game\nor to unpublish it.\n\nYou can also find it in the SHARE screen,\nso please keep it in a safe place.' },
        // ---- 公開/共有モーダル 改装 ----
        'U540': { JPN: 'ゲームを公開する',         ENG: 'Publish Game' },
        'U541': { JPN: 'アーケードに登録',         ENG: 'Register to ARCADE' },
        'U542': { JPN: 'ゲームを公開する',         ENG: 'Publish Game' },
        'U543': { JPN: '共有する',                 ENG: 'Share' },
        'U547': { JPN: 'ゲームを更新する',         ENG: 'Update Game' },
        // ---- 保存/エクスポート統合モーダル ----
        'U544': { JPN: 'ゲームをセーブする',       ENG: 'Save Game' },
        'U545': { JPN: '同名のときは上書き保存されます', ENG: 'Same name will overwrite the existing project' },
        'U546': { JPN: 'エクスポート',             ENG: 'Export' },
        'U550': { JPN: 'ゲームデータ',             ENG: 'Game Data' },
        'U551': { JPN: '「${name}」をけしますか？', ENG: 'Delete "${name}"?' },
        'U552': { JPN: 'この操作は取り消せません。', ENG: 'This action cannot be undone.' },
        'U554': { JPN: 'このゲームを元に、\n他のユーザーが自由にアレンジできます', ENG: 'Others can freely remix your game' },
        'U555': { JPN: 'みんなの公開ギャラリーに表示されます', ENG: 'Displayed in the public gallery' },
        'U548': { JPN: 'コメントは{n}文字までです', ENG: 'Comment is limited to {n} characters' },
        'U549': { JPN: '改行は使えません',         ENG: 'Line breaks are not allowed' },
        'U556': { JPN: 'とじる',                 ENG: 'Close' },
        'U557': { JPN: 'リミックス元のゲームは非公開になりました', ENG: 'The original game has been unpublished' },
        'U558': { JPN: 'リミックス元のゲームを確認できませんでした', ENG: 'Could not verify the original game' },
        'U570': { JPN: '▲このゲームをもとにゲームをつくる', ENG: '▲ Create a new game based on this one' },
        'U580': { JPN: '使い方ガイド',             ENG: 'How to Use' },
        'U581': { JPN: 'タイトルとクリエイター名がデフォルトのままです', ENG: 'Title and creator name are still default' },
        'U582': { JPN: 'このまま公開してもよろしいですか？', ENG: 'Publish anyway?' },
        'U600': { JPN: 'ステージを縮小すると範囲外のデータが削除されます', ENG: 'Shrinking the stage will delete tiles and entities outside the new area' },
        'U601': { JPN: 'プレイヤーがステージに配置されていません', ENG: 'No player placed on the stage' },
        'U602': { JPN: 'このゲームはまだ遊べません', ENG: 'This game is not ready to play' },
        'U603': { JPN: 'デッド',              ENG: 'Death' },
        'U604': { JPN: '＆ダメージ',          ENG: '& On Damage' },
    },

    t(id, vars = {}) {
        const entry = this.I18N[id];
        if (!entry) return '';
        let text = entry[this.currentLang] ?? entry['JPN'] ?? '';
        for (const [key, val] of Object.entries(vars)) {
            text = text.split(`{${key}}`).join(val);
        }
        return text;
    },

    applyLang() {
        const lang = this.currentLang;
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const id = el.getAttribute('data-i18n');
            const entry = this.I18N[id];
            if (entry && entry[lang] !== undefined) {
                el.textContent = entry[lang];
            }
        });
        document.querySelectorAll('[data-i18n-title]').forEach(el => {
            const id = el.getAttribute('data-i18n-title');
            const entry = this.I18N[id];
            if (entry && entry[lang] !== undefined) {
                el.title = entry[lang];
            }
        });
        document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
            const id = el.getAttribute('data-i18n-placeholder');
            const entry = this.I18N[id];
            if (entry && entry[lang] !== undefined) {
                el.placeholder = entry[lang];
            }
        });
        const langLabel = document.getElementById('lang-label');
        if (langLabel) langLabel.textContent = lang;

        document.documentElement.lang = (lang === 'JPN') ? 'ja' : 'en';

        if (typeof StageEditor !== 'undefined') {
            if (StageEditor.updateBgmSelects) StageEditor.updateBgmSelects();
            if (StageEditor.isConfigOpen && StageEditor.renderConfigContent) {
                StageEditor.renderConfigContent();
            }
        }
        if (typeof SpriteEditorPreview !== 'undefined' && SpriteEditorPreview._updatePreviewUI) {
            SpriteEditorPreview._updatePreviewUI();
        }
    },

    initLangBtn() {
        const savedLang = localStorage.getItem('pgk_lang');
        if (savedLang === 'ENG') {
            this.currentLang = 'ENG';
            const btn = document.getElementById('lang-icon-btn');
            if (btn) btn.classList.add('lang-eng');
        } else {
            this.currentLang = 'JPN';
        }
        this.applyLang();

        const langBtn = document.getElementById('lang-icon-btn');
        if (!langBtn) return;
        langBtn.addEventListener('click', () => {
            if (this.currentLang === 'JPN') {
                this.currentLang = 'ENG';
                langBtn.classList.add('lang-eng');
                if (typeof App !== 'undefined' && App.showToast) {
                    App.showToast(this.I18N['U447']?.[this.currentLang] || 'Language set to English');
                }
            } else {
                this.currentLang = 'JPN';
                langBtn.classList.remove('lang-eng');
                if (typeof App !== 'undefined' && App.showToast) {
                    App.showToast(this.I18N['U446']?.[this.currentLang] || '言語を日本語に変更しました');
                }
            }
            localStorage.setItem('pgk_lang', this.currentLang);
            this.applyLang();
        });
    }
};
