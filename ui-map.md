# UIテキスト一覧

このアプリで画面上に表示されうるすべてのテキストデータ（HTML及びJS内メッセージ）の完全版です。

> IDをキーとして部分修正可能。`i18n対応` 列が ✓ のものは lang ボタンで切替が有効。

> **2025年更新**
> - stage-editor.js のリファクタリングに伴い、U291～U445のメッセージ出力元が以下に分散
>   - stage-template-manager.js: U286-U288（テンプレート操作）
>   - stage-canvas-input.js: U291（塗りつぶし制限）ほか
>   - stage-settings.js: ステージ設定関連
>   - stage-editor.js: 中核・Undo関連

| ID | Text_JPN | Text_ENG | 属性・種類 | ファイル名 | i18n対応 |
|----|---------|----------|-----------|-----------|---------|
| U001 | 新規 | New | HTML attribute (title) | index.html | ✓ |
| U002 | NEW | NEW | HTML text node (icon-label) | index.html | ✓ |
| U003 | 読み込み | Open | HTML attribute (title) | index.html | ✓ |
| U004 | OPEN | OPEN | HTML text node (icon-label) | index.html | ✓ |
| U005 | 保存 | Save | HTML attribute (title) | index.html | ✓ |
| U006 | SAVE | SAVE | HTML text node (icon-label) | index.html | ✓ |
| U007 | 共有 | Share | HTML attribute (title) | index.html | ✓ |
| U008 | SHARE | SHARE | HTML text node (icon-label) | index.html | ✓ |
| U009 | プレイ | Play | HTML attribute (title) | index.html | ✓ |
| U010 | PLAY | PLAY | HTML text node (icon-label) | index.html | ✓ |
| U011 | ピクセル | Pixel | HTML attribute (title) | index.html | ✓ |
| U012 | PIXEL | PIXEL | HTML text node (icon-label) | index.html | ✓ |
| U013 | ステージ | Stage | HTML attribute (title) | index.html | ✓ |
| U014 | STAGE | STAGE | HTML text node (icon-label) | index.html | ✓ |
| U015 | サウンド | Sound | HTML attribute (title) | index.html | ✓ |
| U016 | BGM | BGM | HTML text node (icon-label) | index.html | ✓ |
| U017 | My Game | My Game | HTML attribute (value) | index.html | |
| U018 | ゲームタイトル | Game Title | HTML attribute (placeholder) | index.html | |
| U019 | なまえ | Name | HTML attribute (placeholder) | index.html | |
| U020 | いいね！ | Like! | HTML text node | index.html | ✓ |
| U021 | フレーム: — / — | Frame: — / — | HTML text node (JSで動的更新) | index.html | ✓ |
| U022 | 前フレーム | Prev Frame | HTML attribute (title) | index.html | |
| U023 | 再生/停止 | Play/Stop | HTML attribute (title) | index.html | |
| U024 | 次フレーム | Next Frame | HTML attribute (title) | index.html | |
| U025 | フレーム複製 | Duplicate Frame | HTML attribute (title) | index.html | |
| U026 | 削除 | Delete | HTML attribute (title) | index.html | |
| U027 | + | + | HTML text node | index.html | |
| U028 | ペン | Pen | HTML attribute (title) | index.html | |
| U029 | 消しゴム | Eraser | HTML attribute (title) | index.html | |
| U030 | 塗りつぶし | Fill | HTML attribute (title) | index.html | |
| U031 | スポイト | Eyedropper | HTML attribute (title) | index.html | |
| U032 | 取り消し | Undo | HTML attribute (title) | index.html | |
| U033 | 選択 | Select | HTML attribute (title) | index.html | |
| U034 | コピー | Copy | HTML attribute (title) | index.html | |
| U035 | ペースト | Paste | HTML attribute (title) | index.html | |
| U036 | 上下反転 | Flip V | HTML attribute (title) | index.html | |
| U037 | 左右反転 | Flip H | HTML attribute (title) | index.html | |
| U455 | ハンドツール | Hand Tool | HTML attribute (title) | index.html | |
| U456 | 時計回り回転 | Rotate CW | HTML attribute (title) | index.html | |
| U038 | おてほん | Guide | HTML attribute (title) | index.html | |
| U039 | ▼ | ▼ | HTML text node | index.html | |
| U040 | ゲーム設定 | Game Settings | HTML text node | index.html | ✓ |
| U042 | NEW GAME | NEW GAME | HTML attribute (placeholder) | index.html | |
| U043 | クリエイター | Creator | HTML text node (label) | index.html | ✓ |
| U044 | エディットキー | Edit Key | HTML text node (label, PLAY画面Canvas上) | index.html | ✓ |
| U045 | ステージサイズ | Stage Size | HTML text node (label) | index.html | ✓ |
| U046 | 縦 | H | HTML text node | index.html | ✓ |
| U047 | － | － | HTML text node | index.html | |
| U048 | ＋ | ＋ | HTML text node | index.html | |
| U049 | 横 | W | HTML text node | index.html | ✓ |
| U050 | 背景色 | BG Color | HTML text node (label) | index.html | ✓ |
| U051 | なし | None | HTML text node (option) | index.html | ✓ |
| U052 | 無敵 | Invincible | HTML text node | index.html | |
| U053 | クリア | Clear | HTML text node | index.html | |
| U054 | ゲームオーバー | Game Over | HTML text node | index.html | |
| U055 | ボス | Boss | HTML text node | index.html | |
| U056 | 基本ルール | Base Rule | HTML text node (label) | index.html | ✓ |
| U058 | 敵ぜんめつ | Defeat Enemies | HTML text node (option) | index.html | ✓ |
| U060 | サバイバル | Survival | HTML text node (option) | index.html | ✓ |
| U061 | 制限時間 | Time Limit | HTML text node (label) | index.html | ✓ |
| U062 | 分 | min | HTML text node | index.html | ✓ |
| U063 | 秒 | sec | HTML text node | index.html | ✓ |
| U064 | スコア表示 | Show Score | HTML text node (label) | index.html | ✓ |
| U065 | 設定を保存 | Save Settings | HTML text node (button) | index.html | ✓ |
| U066 | 配置 | Place | HTML attribute (title) | index.html | |
| U067 | ✕ | ✕ | HTML text node | index.html | |
| U068 | 素材 | Material | HTML text node | index.html | |
| U069 | ピクセルを選択 | Select Pixel | HTML text node | index.html | ✓ |
| U070 | × | × | HTML text node | index.html | |
| U071 | 完了 | Done | HTML text node (button) | index.html | ✓ |
| U072 | タイプを選択 | Select Type | HTML text node | index.html | ✓ |
| U073 | プレイヤー | Player | HTML text node (button) | index.html | ✓ |
| U074 | てき | Enemy | HTML text node (button) | index.html | ✓ |
| U075 | ブロック・背景 | Block/BG | HTML text node (button) | index.html | ✓ |
| U076 | アイテム | Item | HTML text node (button) | index.html | ✓ |
| U077 | 編集 | Edit | HTML text node | index.html | |
| U078 | BGM名変更 | Rename BGM | HTML text node | index.html | ✓ |
| U079 | BGM名を入力 | Enter BGM Name | HTML attribute (placeholder) | index.html | |
| U080 | コピー＆ペースト | Copy & Paste | HTML text node | index.html | ✓ |
| U081 | トラック | Track | HTML text node (label) | index.html | ✓ |
| U082 | コピー範囲 | Copy Range | HTML text node (label) | index.html | ✓ |
| U083 | ～ | ～ | HTML text node | index.html | |
| U084 | ペースト先 | Paste At | HTML text node (label) | index.html | ✓ |
| U085 | 実行 | Execute | HTML text node (button) | index.html | ✓ |
| U086 | BGM削除 | Delete BGM | HTML attribute (title) | index.html | |
| U087 | 〈 | 〈 | HTML text node | index.html | |
| U088 | タップで名前変更 | Tap to Rename | HTML attribute (title) | index.html | |
| U089 | 〉 | 〉 | HTML text node | index.html | |
| U090 | BGM追加 | Add BGM | HTML attribute (title) | index.html | |
| U091 | 上下ドラッグで変更 | Drag to Change | HTML attribute (title) | index.html | |
| U092 | PLAY/STOP | PLAY/STOP | HTML attribute (title) | index.html | |
| U093 | STEP REC | STEP REC | HTML attribute (title) | index.html | |
| U094 | 戻る | Back | HTML attribute (title) | index.html | |
| U095 | ペン（入力モード） | Pen (Input Mode) | HTML attribute (title) | index.html | |
| U096 | 消しゴム (Long: Clear) | Eraser (Long: Clear) | HTML attribute (title) | index.html | |
| U097 | タイル種別を選択 | Select Tile Type | HTML text node | index.html | |
| U100 | 敵 | Enemy | HTML text node | index.html | |
| U104 | ゴール | Goal | HTML text node | index.html | |
| U105 | キャンセル | Cancel | HTML text node (button) | index.html | |
| U106 | プレイヤー設定 | Player Settings | HTML text node | index.html | |
| U107 | メイン (必須) | Main (Required) | HTML text node | index.html | |
| U108 | アニメーション (任意) | Animation (Optional) | HTML text node | index.html | |
| U109 | LIFE表示 | Show LIFE | HTML text node | index.html | |
| U110 | LIFE数 | LIFE Count | HTML text node | index.html | |
| U111 | ∞ | ∞ | HTML text node | index.html | |
| U112 | 攻撃方法 | Attack Type | HTML text node | index.html | |
| U113 | 踏む | Stomp | HTML text node | index.html | |
| U114 | 武器 | Weapon | HTML text node | index.html | |
| U115 | 効果音 | Sound Effect | HTML text node | index.html | |
| U116 | Jump ♪ | Jump ♪ | HTML text node | index.html | |
| U117 | Attack ♪ | Attack ♪ | HTML text node | index.html | |
| U118 | Damage ♪ | Damage ♪ | HTML text node | index.html | |
| U119 | KO ♪ | KO ♪ | HTML text node | index.html | |
| U120 | 決定 | OK | HTML text node (button) | index.html | |
| U121 | 敵設定 | Enemy Settings | HTML text node | index.html | |
| U122 | 移動パターン | Move Pattern | HTML text node | index.html | |
| U123 | 往復 | Back & Forth | HTML text node | index.html | |
| U124 | ジャンプ | Jump | HTML text node | index.html | |
| U125 | 追跡 | Chase | HTML text node | index.html | |
| U126 | 素材設定 | Block Settings | HTML text node | index.html | |
| U127 | アニメ | Anim | HTML text node | index.html | |
| U129 | アイテム設定 | Item Settings | HTML text node | index.html | |
| U130 | 効果 | Effect | HTML text node | index.html | |
| U131 | ライフアップ | Life Up | HTML text node | index.html | |
| U132 | 武器取得 | Get Weapon | HTML text node | index.html | |
| U133 | ボム | Bomb | HTML text node | index.html | |
| U134 | Get ♪ | Get ♪ | HTML text node | index.html | |
| U135 | ゴール設定 | Goal Settings | HTML text node | index.html | |
| U136 | ゴールにたどり着く | Reach the Goal | HTML text node | index.html | |
| U137 | 全アイテム取得 | Get All Items | HTML text node | index.html | |
| U138 | 敵全滅 | Defeat All Enemies | HTML text node | index.html | |
| U139 | デフォルト | Default | HTML text node | index.html | |
| U140 | ゲームを共有 | Share Game | HTML text node (heading) | index.html | ✓ |
| U141 | リミックスOK | Allow Remix | HTML text node (label) | index.html | ✓ |
| U142 | 公開中 | Published | HTML text node | index.html | ✓ |
| U143 | ✓ コピーしました | ✓ Copied | HTML text node | index.html | ✓ |
| U144 | データを移動 | Transfer Data | HTML text node (heading) | index.html | ✓ |
| U145 | もどる | Back | HTML text node (button) | index.html | ✓ |
| U146 | ゲームをひらく | Select Data | HTML text node (開くモーダル 見出し) | index.html | ✓ |
| U147 | ひらく | Open | HTML text node (button) | index.html | ✓ |
| U148 | けす | Delete | HTML text node (button) | index.html | ✓ |
| U149 | やめる | Cancel | HTML text node (button) | index.html | ✓ |
| U150 | 新しくゲームをつくる | Create New Game | HTML text node | index.html | ✓ |
| U151 | つくる | Create | HTML text node (button) | index.html | ✓ |
| U152 | カラープリセット | Color Preset | HTML text node | index.html | ✓ |
| U153 | ファミトリー | Famitory | HTML text node | index.html | ✓ |
| U154 | (28色) | (28 colors) | HTML text node | index.html | |
| U155 | パステル | Pastel | HTML text node | index.html | ✓ |
| U156 | (16色) | (16 colors) | HTML text node | index.html | |
| U157 | ファミコン | Famicom | HTML text node | index.html | ✓ |
| U158 | (54色) | (54 colors) | HTML text node | index.html | |
| U159 | ゲームボーイ | Game Boy | HTML text node | index.html | ✓ |
| U160 | (4色) | (4 colors) | HTML text node | index.html | |
| U161 | モノクロ | Mono | HTML text node | index.html | ✓ |
| U162 | (8色) | (8 colors) | HTML text node | index.html | |
| U163 | ついか | Add | HTML text node (button) | index.html | ✓ |
| U164 | おきかえ | Replace | HTML text node (button) | index.html | ✓ |
| U165 | とじる | Close | HTML text node (button) | index.html | ✓ |
| U166 | 値を入力を | Enter Value | HTML text node | index.html | ✓ |
| U167 | セーブしました | Saved! | HTML text node (toast) | index.html | ✓ |
| U168 | この作品を公開しますか？ | Publish this game? | HTML text node | index.html | ✓ |
| U169 | はい | Yes | HTML text node (button) | index.html | ✓ |
| U170 | なまえをつけてセーブ | Save As | HTML text node | index.html | ✓ |
| U171 | Project Name | Project Name | HTML attribute (placeholder) | index.html | |
| U172 | セーブ | Save | HTML text node (button) | index.html | ✓ |
| U173 | (削除: エディットキー入力) | (removed: edit key label) | HTML text node | index.html | |
| U174 | このゲームを編集するには\nエディットキーが必要です | An edit key is required\nto edit this game. | HTML text node (改行あり) | index.html | ✓ |
| U175 | 8桁のキー | 8-digit key | HTML attribute (placeholder) | index.html | ✓ |
| U176 | 認証 | Verify | HTML text node (button) | index.html | ✓ |
| U177 | 複製 | Duplicate | JS message/literal | sprite-editor.js | ✓ |
| U178 | 削除 | Delete | JS message/literal | sprite-editor.js | ✓ |
| U179 | キャンセル | Cancel | HTML button / JS literal | index.html / sprite-editor.js | ✓ |
| U180 | プリセットを選択してください | Please select a preset | JS message/literal | sprite-editor.js | ✓ |
| U181 | 現在のパレットをおきかえますか？\nピクセルの色が変わる可能性があります。 | Replace the current palette?\nPixel colors may change. | JS message/literal | sprite-editor.js | ✓ |
| U182 | ▶ | ▶ | JS dom text assign | sprite-editor.js | |
| U183 | 最低1色は必要です | At least 1 color is required | JS message/literal | sprite-editor.js | ✓ |
| U184 | この色を削除しますか？\n（使用されているドットは透明になります） | Delete this color?\n(Dots using this color will become transparent.) | JS message/literal | sprite-editor.js | |
| U185 | 縮小すると細かい情報が失われます。続行しますか？ | Shrinking may lose detail. Continue? | JS message/literal | sprite-editor.js | |
| U186 | これ以上削除できません | Cannot delete any more | JS message/literal | sprite-editor.js | ✓ |
| U187 | このピクセルを削除しますか？\n（使用されている箇所は削除されます） | Delete this pixel?\n(All usages will be removed.) | JS message/literal | sprite-editor.js | |
| U188 | ピクセルをクリアしますか？ | Clear this pixel? | JS message/literal | sprite-editor.js | |
| U189 | <rect x= | <rect x= | JS dom text assign | sprite-editor.js | |
| U190 | <path d= | <path d= | JS dom text assign | sprite-editor.js | |
| U191 | フレーム: — / — | Frame: — / — | JS dom text assign (U523使用) | sprite-editor-preview.js | ✓ |
| U192 | フレーム: {n}/{total} | Frame: {n}/{total} | JS dom text assign (U523使用) | sprite-editor-preview.js | ✓ |
| U193 | プレイヤー | Player | JS message/literal | stage-editor.js | ✓ |
| U194 | てき | Enemy | JS message/literal | stage-editor.js | ✓ |
| U195 | ブロック・背景 | Block/BG | JS message/literal | stage-editor.js | ✓ |
| U196 | アイテム | Item | JS message/literal | stage-editor.js | ✓ |
| U197 | ゴール | Goal | JS message/literal | stage-editor.js | ✓ |
| U198 | 基本 | Base | JS message/literal | stage-editor.js | ✓ |
| U199 | 歩き | Walk | JS message/literal | stage-editor.js | ✓ |
| U200 | のぼる | Climb | JS message/literal | stage-editor.js | ✓ |
| U201 | ジャンプ | Jump | JS message/literal | stage-editor.js | ✓ |
| U202 | 攻撃 | Attack | JS message/literal | stage-editor.js | ✓ |
| U203 | 基本 | Base | JS message/literal | stage-editor.js | ✓ |
| U204 | ライフ | Life | JS message/literal | stage-editor.js | ✓ |
| U205 | 変身アイテム | Morph Item | JS message/literal | stage-editor.js | ✓ |
| U206 | 能力 | Abilities | JS message/literal | stage-editor.js | ✓ |
| U207 | 足の速さ | Move Speed | JS message/literal | stage-editor.js | ✓ |
| U208 | ジャンプ力 | Jump Power | JS message/literal | stage-editor.js | ✓ |
| U209 | 2段ジャンプ | Double Jump | JS message/literal | stage-editor.js | ✓ |
| U210 | ライフ数 | Life Count | JS message/literal | stage-editor.js | ✓ |
| U211 | 特性 | Traits | JS message/literal | stage-editor.js | ✓ |
| U212 | うろうろ | Wander | JS HTML template | stage-editor.js | ✓ |
| U455 | ジグザグ | Zigzag | JS HTML template (option) | stage-editor.js | ✓ |
| U213 | 動かない | Static | JS HTML template | stage-editor.js | ✓ |
| U214 | ぴょんぴょん | Hop | JS HTML template | stage-editor.js | ✓ |
| U215 | うろぴょん | Wander+Hop | JS HTML template | stage-editor.js | ✓ |
| U216 | 追いかけてくる | Chase | JS HTML template | stage-editor.js | ✓ |
| U217 | とっしん | Rush | JS HTML template | stage-editor.js | ✓ |
| U218 | 空中 | Aerial | JS message/literal | stage-editor.js | ✓ |
| U219 | ボスてき | Boss Enemy | JS message/literal | stage-editor.js | ✓ |
| U220 | なし | None | JS HTML template | stage-editor.js | ✓ |
| U221 | コイン | Coin | JS HTML template | stage-editor.js | ✓ |
| U222 | むてき | Invincible | JS HTML template | stage-editor.js | ✓ |
| U223 | ライフアップ | Life Up | JS HTML template | stage-editor.js | ✓ |
| U224 | クリア | Clear | JS HTML template | stage-editor.js | ✓ |
| U225 | 武器 | Weapon | JS HTML template | stage-editor.js | ✓ |
| U226 | ボム | Bomb | JS HTML template | stage-editor.js | ✓ |
| U228 | 武器 | Weapon | JS message/literal | stage-editor.js | ✓ |
| U229 | 近接 | Melee | JS HTML template | stage-editor.js | ✓ |
| U230 | ストレート | Straight | JS HTML template | stage-editor.js | ✓ |
| U231 | 山なり | Arc | JS HTML template | stage-editor.js | ✓ |
| U459 | 上昇 | Rise | JS HTML template | stage-editor.js | ✓ |
| U232 | 落下 | Drop Down | JS HTML template | stage-editor.js | ✓ |
| U233 | 拡散 | Spread | JS HTML template | stage-editor.js | ✓ |
| U234 | ブーメラン | Boomerang | JS HTML template | stage-editor.js | ✓ |
| U235 | ピンボール | Pinball | JS HTML template | stage-editor.js | ✓ |
| U236 | 回転 | Rotate | JS HTML template | stage-editor.js | ✓ |
| U237 | 速度 | Speed | JS message/literal | stage-editor.js | ✓ |
| U238 | 連射 | Rapid Fire | JS message/literal | stage-editor.js | ✓ |
| U239 | 届く距離 | Range | JS message/literal | stage-editor.js | ✓ |
| U240 | 効果音 | Sound FX | JS message/literal | stage-editor.js | ✓ |
| U241 | ジャンプ音 | Jump SFX | JS message/literal | stage-editor.js | ✓ |
| U242 | 攻撃音 | Attack SFX | JS message/literal | stage-editor.js | ✓ |
| U243 | ダメージ音 | Damage SFX | JS message/literal | stage-editor.js | ✓ |
| U244 | ゲット音 | Get SFX | JS message/literal | stage-editor.js | ✓ |
| U245 | 横移動 | Horizontal | JS HTML template | stage-editor.js | ✓ |
| U246 | 縦移動 | Vertical | JS HTML template | stage-editor.js | ✓ |
| U247 | 落下 | Fall | JS HTML template | stage-editor.js | ✓ |
| U248 | はしご | Ladder | JS HTML template | stage-editor.js | ✓ |
| U249 | スプリング | Spring | JS HTML template | stage-editor.js | ✓ |
| U250 | とびら | Door | JS HTML template | stage-editor.js | ✓ |
| U456 | 巣穴 | Spawner | JS HTML template (option) | stage-editor.js | ✓ |
| U605 | トゲ | Spikes | JS HTML template (option) | stage-editor.js | ✓ |
| U606 | 看板 | Sign | JS HTML template (option) | stage-editor.js | ✓ |
| U607 | 1回のみ | Once Only | JS HTML template (toggle) | stage-editor.js | ✓ |
| U457 | てき | Enemy | JS HTML template (label/option) | stage-editor.js | ✓ |
| U458 | 頻度 | Frequency | JS message/literal | stage-editor.js | ✓ |
| U251 | はねる力 | Spring Power | JS message/literal | stage-editor.js | ✓ |
| U252 | キャラクターが通れる | Character can pass | JS message/literal | stage-editor.js | ✓ |
| U253 | 耐久性 | Durability | JS message/literal | stage-editor.js | ✓ |
| U254 | カギ | Key | JS HTML template | stage-editor.js | ✓ |
| U255 | 最大30字（漢字不可） | Max 60 chars (no Kanji) | JS message/literal | stage-editor.js | ✓ |
| U256 | ジャンプ01 | Jump01 | JS message/literal | stage-editor.js | ✓ |
| U257 | ジャンプ02 | Jump02 | JS message/literal | stage-editor.js | ✓ |
| U258 | ジャンプ03 | Jump03 | JS message/literal | stage-editor.js | ✓ |
| U259 | ジャンプ04 | Jump04 | JS message/literal | stage-editor.js | ✓ |
| U260 | ジャンプ05 | Jump05 | JS message/literal | stage-editor.js | ✓ |
| U261 | 攻撃01 | Attack01 | JS message/literal | stage-editor.js | ✓ |
| U262 | 攻撃02 | Attack02 | JS message/literal | stage-editor.js | ✓ |
| U263 | 攻撃03 | Attack03 | JS message/literal | stage-editor.js | ✓ |
| U264 | 攻撃04 | Attack04 | JS message/literal | stage-editor.js | ✓ |
| U265 | 攻撃05 | Attack05 | JS message/literal | stage-editor.js | ✓ |
| U266 | ダメージ_01 | Damage_01 | JS message/literal | stage-editor.js | ✓ |
| U267 | ダメージ_02 | Damage_02 | JS message/literal | stage-editor.js | ✓ |
| U268 | ダメージ_03 | Damage_03 | JS message/literal | stage-editor.js | ✓ |
| U269 | ダメージ_04 | Damage_04 | JS message/literal | stage-editor.js | ✓ |
| U270 | ダメージ_05 | Damage_05 | JS message/literal | stage-editor.js | ✓ |
| U271 | ゲット_01 | Get_01 | JS message/literal | stage-editor.js | ✓ |
| U272 | ゲット_02 | Get_02 | JS message/literal | stage-editor.js | ✓ |
| U273 | ゲット_03 | Get_03 | JS message/literal | stage-editor.js | ✓ |
| U274 | ゲット_04 | Get_04 | JS message/literal | stage-editor.js | ✓ |
| U275 | ゲット_05 | Get_05 | JS message/literal | stage-editor.js | ✓ |
| U276 | その他01(決定) | Other01(OK) | JS message/literal | stage-editor.js | ✓ |
| U277 | その他02(キャンセル) | Other02(Cancel) | JS message/literal | stage-editor.js | ✓ |
| U278 | その他03(カーソル) | Other03(Cursor) | JS message/literal | stage-editor.js | ✓ |
| U279 | その他04(ポーズ) | Other04(Pause) | JS message/literal | stage-editor.js | ✓ |
| U280 | その他05(爆発) | Other05(Explosion) | JS message/literal | stage-editor.js | ✓ |
| U281 | ダメージ | Damage | JS message/literal | stage-editor.js | ✓ |
| U282 | ゲット | Get | JS message/literal | stage-editor.js | ✓ |
| U283 | ■ | ■ | JS dom text assign | stage-editor.js | |
| U284 | ▶ | ▶ | JS dom text assign | stage-editor.js | |
| U285 | ピクセルを登録してください | Please register a pixel | JS message/literal | stage-editor.js | ✓ |
| U286 | 複製 | Duplicate | JS message/literal | stage-editor.js | ✓ |
| U287 | 削除 | Delete | JS message/literal | stage-editor.js | ✓ |
| U288 | キャンセル | Cancel | JS message/literal | stage-editor.js | ✓ |
| U289 | このタイルを削除しますか？ | Delete this tile? | JS message/literal | stage-editor.js | |
| U290 | ステージエディタの反転機能は未実装です | Flip function is not yet implemented in the stage editor | JS message/literal | stage-editor.js | |
| U291 | キャラクターやアイテムで塗りつぶしはできません | Cannot fill with characters or items | JS message/literal | stage-canvas-input.js | ✓ |
| U292 | すべてのタイルを削除しますか？ | Delete all tiles? | JS message/literal | stage-editor.js | |
| U293 | サバイバル時間 | Survival Time | JS message/literal | stage-editor.js | |
| U294 | 制限時間 | Time Limit | JS message/literal | stage-editor.js | |
| U295 | 音色を選択 | Select Tone | JS message/literal | bgm-editor.js | |
| U296 | ノーマル | Normal | JS object config | bgm-editor.js | |
| U297 | ノーマル（短音） | Normal (Short) | JS object config | bgm-editor.js | |
| U298 | ノーマル（フェードイン） | Normal (Fade In) | JS object config | bgm-editor.js | |
| U299 | ビビッド | Vivid | JS object config | bgm-editor.js | |
| U300 | ビビッド（短音） | Vivid (Short) | JS object config | bgm-editor.js | |
| U301 | ビビッド（フェードイン） | Vivid (Fade In) | JS object config | bgm-editor.js | |
| U302 | 高速トレモロ | Fast Tremolo | JS message/literal | bgm-editor.js | |
| U532 | ノーマル（スライド） | Normal (Slide) | JS object config | bgm-editor.js | |
| U533 | ビビッド（スライド） | Vivid (Slide) | JS object config | bgm-editor.js | |
| U303 | ソフト | Soft | JS object config | bgm-editor.js | |
| U304 | ハード | Hard | JS object config | bgm-editor.js | |
| U305 | キック | Kick | JS message/literal | bgm-editor.js | |
| U306 | 閉じる | Close | JS message/literal | bgm-editor.js | |
| U307 | 最後のBGMは削除できません | Cannot delete the last BGM | JS message/literal | bgm-editor.js | |
| U308 | を削除しますか？ | Delete this BGM? | JS message/literal | bgm-editor.js | |
| U309 | ▶ | ▶ | JS dom text assign | bgm-editor.js | |
| U310 | ■ | ■ | JS dom text assign | bgm-editor.js | |
| U311 | 操作を選択 (delete / duplicate / rename) | Select action (delete / duplicate / rename) | JS message/literal | bgm-editor.js | |
| U312 | 新しい名前 | New Name | JS message/literal | bgm-editor.js | |
| U313 | 「${this.getCurrentSong().name}」を削除しますか？ | Delete "${this.getCurrentSong().name}"? | JS message/literal | bgm-editor.js | |
| U314 | Tr${this.currentTrack + 1}の全ノートを削除しますか？ | Delete all notes in Tr${this.currentTrack + 1}? | JS message/literal | bgm-editor.js | |
| U315 | コピーする範囲を選択してください | Select the range to copy | JS message/literal | bgm-editor.js | |
| U316 | ${notes.length} 個のノートをコピーしました | Copied ${notes.length} note(s) | JS message/literal | bgm-editor.js | |
| U317 | クリップボードが空です | Clipboard is empty | JS message/literal | bgm-editor.js | |
| U318 | <rect x= | <rect x= | JS dom text assign | bgm-editor.js | |
| U319 | <path d= | <path d= | JS dom text assign | bgm-editor.js | |
| U320 | 0 | 0 | JS dom text assign | bgm-editor.js | |
| U321 | 値を入力 | Enter Value | JS message/literal | bgm-editor.js | |
| U322 | トラックを選択してください | Please select a track | JS message/literal | bgm-editor.js | |
| U323 | コピー範囲が不正です | Invalid copy range | JS message/literal | bgm-editor.js | |
| U324 | ジャンプ_01 | Jump_01 | JS message/literal | app.js | |
| U325 | ジャンプ_02 | Jump_02 | JS message/literal | app.js | |
| U326 | ジャンプ_03 | Jump_03 | JS message/literal | app.js | |
| U327 | ジャンプ_04 | Jump_04 | JS message/literal | app.js | |
| U328 | ジャンプ_05 | Jump_05 | JS message/literal | app.js | |
| U583 | ジャンプ_06 | Jump_06 | JS message/literal | app.js | |
| U329 | 攻撃_01 | Attack_01 | JS message/literal | app.js | |
| U330 | 攻撃_02 | Attack_02 | JS message/literal | app.js | |
| U331 | 攻撃_03 | Attack_03 | JS message/literal | app.js | |
| U332 | 攻撃_04 | Attack_04 | JS message/literal | app.js | |
| U333 | 攻撃_05 | Attack_05 | JS message/literal | app.js | |
| U334 | ダメージ_01 | Damage_01 | JS message/literal | app.js | |
| U335 | ダメージ_02 | Damage_02 | JS message/literal | app.js | |
| U336 | ダメージ_03 | Damage_03 | JS message/literal | app.js | |
| U337 | ダメージ_04 | Damage_04 | JS message/literal | app.js | |
| U338 | ダメージ_05 | Damage_05 | JS message/literal | app.js | |
| U339 | ゲット_01 | Get_01 | JS message/literal | app.js | |
| U340 | ゲット_02 | Get_02 | JS message/literal | app.js | |
| U341 | ゲット_03 | Get_03 | JS message/literal | app.js | |
| U342 | ゲット_04 | Get_04 | JS message/literal | app.js | |
| U343 | ゲット_05 | Get_05 | JS message/literal | app.js | |
| U344 | その他_01(決定) | Other_01(OK) | JS message/literal | app.js | |
| U345 | その他_02(キャンセル) | Other_02(Cancel) | JS message/literal | app.js | |
| U346 | その他_03(カーソル) | Other_03(Cursor) | JS message/literal | app.js | |
| U347 | その他_04(ポーズ) | Other_04(Pause) | JS message/literal | app.js | |
| U348 | その他_05(爆発) | Other_05(Explosion) | JS message/literal | app.js | |
| U349 | ファミトリー | Famitory | JS message/literal | app.js | |
| U350 | パステル | Pastel | JS message/literal | app.js | |
| U351 | ファミコン | Famicom | JS message/literal | app.js | |
| U352 | ゲームボーイ | Game Boy | JS message/literal | app.js | |
| U353 | モノクロ | Mono | JS message/literal | app.js | |
| U354 | 編集モードに切り替わりました | Switched to Edit Mode | JS message/literal | app.js | ✓ |
| U435 | いいえ | No | JS message/literal | app.js | ✓ |
| U436 | エディットキーをコピーしました | Edit key copied | JS message/literal | app.js | ✓ |
| U437 | スコアをシェアする | Share Score | HTML text node (button) | index.html | ✓ |
| U438 | コンティニュー | Continue | HTML text node (button) | index.html | ✓ |
| U439 | リミックスする | Remix | HTML text node (button) | index.html | ✓ |
| U355 | タイトル変更 | Edit Title | JS message/literal | app.js | |
| U356 | ゲームタイトルを入力 | Enter Game Title | JS message/literal | app.js | |
| U357 | なまえ変更 | Edit Name | JS message/literal | app.js | |
| U358 | なまえを入力 | Enter Name | JS message/literal | app.js | |
| U359 | セーブしました | Saved! | JS message/literal | app.js | |
| U360 | 保存する | Save | JS message/literal | app.js | |
| U361 | 保存しない | Don't Save | JS message/literal | app.js | |
| U362 | キャンセル | Cancel | JS message/literal | app.js | |
| U363 | 「${name}」を開きました | Opened "${name}" | JS message/literal | app.js | |
| U364 | プロジェクトの読み込みに失敗しました | Failed to load project | JS message/literal | app.js | |
| U365 | 「${importName}」としてインポートしました。\n今すぐ開きますか？ | Imported as "${importName}".\nOpen now? | JS message/literal | app.js | |
| U366 | インポートしました。「開く」メニューから選択できます。 | Imported. You can open it from the "Open" menu. | JS message/literal | app.js | |
| U367 | ファイルの読み込みに失敗しました | Failed to read file | JS message/literal | app.js | |
| U368 | そのなまえは すでに つかわれています | That name is already in use | JS message/literal | app.js | |
| U369 | あたらしいゲームを つくりました | New game created! | JS message/literal | app.js | |
| U370 | セーブデータなし | No save data | JS message/literal | app.js | ✓ |
| U371 | <div style= | <div style= | JS dom text assign | app.js | |
| U372 | のコピー | copy of | JS message/literal | app.js | |
| U373 | この作品を公開しますか？ | Publish this game? | JS message/literal | app.js | |
| U374 | 公開中の作品を更新しますか？ | Update the published game? | JS message/literal | app.js | |
| U375 | URLが発行され、だれでもプレイできるようになります | A URL will be generated so anyone can play | JS message/literal | app.js | |
| U376 | 現在の内容で上書き保存されます | The current content will be overwritten | JS message/literal | app.js | |
| U377 | 処理中です…少しお待ちください | Processing… Please wait | JS message/literal | app.js | |
| U378 | クラウド接続がありません | No cloud connection | JS message/literal | app.js | |
| U379 | 保存に失敗しました | Save failed | JS message/literal | app.js | |
| U380 | 公開しました | Published! | JS message/literal | app.js | |
| U381 | 更新しました | Updated! | JS message/literal | app.js | |
| U382 | 保存でエラーが発生しました | An error occurred while saving | JS message/literal | app.js | |
| U383 | URLを コピーしました | Copied URL | JS message/literal | app.js | |
| U384 | コピーに失敗しました | Copy failed | JS message/literal | app.js | |
| U386 | {gameName} を作りました！\nブラウザですぐ遊べます👇\n{url}\n\n#{hashTag} #Famitory #indiegame #pixelart | Made "{gameName}"!\nPlay in your browser👇\n{url}\n\n#{hashTag} #Famitory #indiegame #pixelart | JS message/literal (Xシェア用) | app-share.js | |
| U386D | {gameName} を作りました！\nブラウザですぐ遊べます。\n{url} | I made a game called "{gameName}"!\nPlay it right in your browser.\n{url} | JS message/literal (Discordシェア用) | app-share.js | |
| U388 | Discord用に コピーしました | Copied for Discord | JS message/literal | app.js | |
| U389 | プロジェクト名を入力してください | Please enter a project name | JS message/literal | app.js | |
| U390 | 「${newName}」として保存しました | Saved as "${newName}" | JS message/literal | app.js | |
| U391 | FAMITORYでゲームを作ったよ！🎮\nプレイしてみてね！ | I made a game on FAMITORY! 🎮\nGive it a try! | JS message/literal | share.js | |
| U392 | 共有URL生成中... | Generating share URL... | JS message/literal | share.js | |
| U393 | エラー：保存に失敗しました | Error: Save failed | JS message/literal | share.js | |
| U394 | サバイバルモードでは制限時間を設定してください | Please set a time limit for Survival mode | JS message/literal | game-engine.js | |
| U396 | ひみつのメッセージ | Secret Message | JS message/literal | game-engine.js | |
| U397 | STAGE CLEAR! | STAGE CLEAR! | JS dom text assign | game-engine.js | |
| U398 | GAME OVER | GAME OVER | JS dom text assign | game-engine.js | |
| U399 | ノイズ | Noise | JS dom text assign | bgm-editor.js | |
| U400 | ドラム | Drum | JS dom text assign | bgm-editor.js | |
| U401 | エクスポート | Export | HTML text node | index.html | ✓ |
| U402 | インポート | Import | HTML text node | index.html | ✓ |
| U403 | ゲームタイトル | Game Title | HTML text node (label) | index.html | ✓ |
| U404 | リミックスをはじめる | Start Remix | JS modal header (共用) | app-project.js / game-engine.js | ✓ |
| U405 | はじめる | Start | JS modal submit button | app-project.js / game-engine.js | ✓ |
| U406 | 複製 | Duplicate | JS action menu | bgm-editor.js | |
| U407 | 削除 | Delete | JS action menu | bgm-editor.js | |
| U408 | キャンセル | Cancel | JS action menu | bgm-editor.js | |
| U409 | のコピー | copy of | JS message/literal | bgm-editor.js | |
| U410 | 言語切替 | Language | HTML attribute (title) | index.html | |
| U411 | JPN | JPN | HTML text node (lang-label) | index.html | ✓ |
| U412 | ENG | ENG | HTML text node (lang-label) | index.html | ✓ |
| U413 | ステージ | Stage | HTML text node (bgm-label) | index.html | |
| U414 | 無敵 | Invincible | HTML text node (bgm-label) | index.html | |
| U415 | クリア | Win | HTML text node (bgm-label) | index.html | |
| U416 | ゲームオーバー | Game Over | HTML text node (bgm-label) | index.html | |
| U417 | ボス | Boss | HTML text node (bgm-label) | index.html | |
| U418 | なし | None | JS message/literal | stage-editor.js | |
| U419 | コピー | Copy | HTML text node (button) | index.html | |
| U420 | URLをコピー | Copy URL | HTML text node (button) | index.html | ✓ |
| U421 | Xに投稿 | Post on X | HTML text node (button) | index.html | ✓ |
| U422 | Discordに投稿 | Post on Discord | HTML text node (button) | index.html | ✓ |
| U423 | はじめから使える | Available from start | JS HTML template | stage-editor.js | ✓ |
| U424 | てきの動き | Move Type | JS HTML template | stage-editor.js | ✓ |
| U425 | ドロップ | Drop Item | JS HTML template | stage-editor.js | ✓ |
| U426 | ギミック | Gimmick | JS HTML template | stage-editor.js | ✓ |
| U427 | 種類 | Type | JS HTML template | stage-editor.js | ✓ |
| U428 | 軌道 | Trajectory | JS HTML template | stage-editor.js | ✓ |
| U430 | カラー編集 | Color Edit | JS text | sprite-editor.js | |
| U431 | 現在 | Current | JS text | sprite-editor.js | |
| U432 | 編集中 | Editing | JS text | sprite-editor.js | |
| U433 | よく使う色 | Recent Colors | JS text | sprite-editor.js | |
| U434 | はい | Yes | JS text (button) | app.js | ✓ |
| U435 | いいえ | No | JS text (button) | app.js | ✓ |
| U306 | 閉じる | Close | HTML button / JS literal | index.html / bgm-editor.js | ✓ |
| U436 | エディットキーをコピーしました | Edit key copied | Toast message | stage-editor.js | ✓ |
| U437 | スコアをシェアする | Share Score | HTML text node (button) | index.html | ✓ |
| U438 | コンティニュー | Continue | HTML text node (button) | index.html | ✓ |
| U439 | リミックスする | Remix | HTML text node (button) | index.html | ✓ |
| U441 | スコアを共有 | Share Score | HTML text node (header) | index.html | ✓ |
| U442 | もどる | Back | HTML text node (button) | index.html | ✓ |
| U443 | ✓ コピーしました | ✓ Copied | HTML text node | index.html | ✓ |
| U444 | キーが一致しません | Key mismatch | HTML text node | index.html | ✓ |
| U445 | メッセージ | Message | JS HTML template | stage-editor.js | ✓ |
| U446 | 言語を日本語に変更しました | Language set to Japanese | Toast message | app-i18n.js | ✓ |
| U447 | Language set to English | Language set to English | Toast message | app-i18n.js | ✓ |
| U448 | はりつき | Cling | JS HTML template (option) | stage-editor.js | ✓ |
| U460 | 効果音 | Sound Effects | HTML text node (label) | index.html | ✓ |
| U461 | 敵撃破 | Enemy Defeat | HTML text node (label) | index.html | ✓ |
| U462 | アイテム取得 | Item Get | HTML text node (label) | index.html | ✓ |
| U463 | コイン | Coin | HTML text node (label) | index.html | ✓ |
| U464 | パワーアップ | Power Up | HTML text node (label) | index.html | ✓ |
| U465 | キーアイテム | Key Item | HTML text node (label) | index.html | ✓ |
| U466 | 環境 | Environment | HTML text node (label) | index.html | ✓ |
| U467 | ブロック破壊 | Block Break | HTML text node (label) | index.html | ✓ |
| U468 | 扉解錠 | Door Unlock | HTML text node (label) | index.html | ✓ |
| U469 | 爆発 | Explosion | HTML text node (label) | index.html | ✓ |
| U397 | STAGE CLEAR! | STAGE CLEAR! | JS dom text assign / i18n | game-renderer.js / app-i18n.js | ✓ |
| U398 | GAME OVER | GAME OVER | JS dom text assign / i18n | game-renderer.js / app-i18n.js | ✓ |
| U449 | PUSH START | PUSH START | JS dom text assign | game-renderer.js | ✓ |
| U450 | PAUSE | PAUSE | JS dom text assign | game-renderer.js | ✓ |
| U451 | Bダッシュ | B-Dash | JS message/literal | stage-editor.js | ✓ |
| U452 | カラーパレット | Color Palette | JS HTML template | stage-settings.js | ✓ |
| U453 | {gameName} クリア！\nScore: {score}\nブラウザですぐ遊べます👇\n{url}\n\n#{hashTag}... | Cleared {gameName}!\nScore: {score}\nPlay it now👇... | JS message/literal (Xシェア用) | app-share.js | ✓ |
| U453D | {gameName} クリア！ Score: {score}\n{url} | Cleared {gameName}! Score: {score}\n{url} | JS message/literal (Discordシェア用) | app-share.js | ✓ |
| U454 | {gameName} GAME OVER\nScore: {score}\nくやしい…やってみて👇\n{url}\n\n#{hashTag}... | {gameName} — GAME OVER\nScore: {score}\nSo close... give it a try👇... | JS message/literal (Xシェア用) | app-share.js | ✓ |
| U454D | {gameName} GAME OVER / Score: {score}\nくやしい…やってみて！\n{url} | {gameName} — GAME OVER / Score: {score}\nSo close... give it a try!\n{url} | JS message/literal (Discordシェア用) | app-share.js | ✓ |
| U501 | コメント | Comment | HTML text node (label) | index.html | ✓ |
| U502 | サムネイル | Thumbnail | HTML text node (label) | index.html | ✓ |
| U503 | サムネイル未設定 | No thumbnail | HTML text node | index.html | ✓ |
| U504 | プレイ画面から取得 | Capture from Play | HTML button label | index.html | ✓ |
| U506 | クリア | Clear | HTML button label | index.html | ✓ |
| U507 | まずゲームを一度プレイしてください | Please play the game once first | JS toast | app-arcade-panel.js | ✓ |
| U508 | ARCADEに登録しない | Do not register to ARCADE | HTML checkbox label | index.html | ✓ |
| U509 | ARCADE | ARCADE | HTML nav label / screen title | index.html | ✓ |
| U510 | タイトル・作者・コメントで検索 | Search title / creator / comment | HTML input placeholder | index.html | ✓ |
| U511 | 更新 | Refresh | HTML button title | index.html | ✓ |
| U512 | 並び順 | Sort | HTML text (label) | index.html | ✓ |
| U513 | いいね数 | Likes | HTML option label | index.html | ✓ |
| U514 | 新着 | Newest | HTML option label | index.html | ✓ |
| U515 | 更新順 | Updated | HTML option label | index.html | ✓ |
| U516 | 作品がありません | No games | HTML text | index.html | ✓ |
| U517 | 読み込み中… | Loading… | HTML text | index.html | ✓ |
| U470 | アニメーション | Animation | JS message/literal (中項目カード見出し) | stage-editor.js | ✓ |
| U471 | 設定 | Settings | JS message/literal (中項目カード見出し) | stage-editor.js | ✓ |
| U472 | 基本設定 | Basics | HTML text node (ゲーム設定 基本設定カード見出し) | index.html | ✓ |
| U520 | ミュート | Mute | JS attribute (title) BGMチャンネルストリップのミュートバッジ | bgm-editor.js | ✓ |
| U524 | 非公開にする | Unpublish | HTML text node (シェアダイアログ 非公開化ボタン) | index.html | ✓ |
| U525 | 非公開にしますか？ | Unpublish this game? | JS message/literal (非公開化確認ダイアログ 見出し) | app-share.js | ✓ |
| U526 | だれもアクセスできなくなります。再公開するといつでも同じURLに戻せます。 | The game will become inaccessible to everyone. You can republish it any time at the same URL. | JS message/literal (非公開化確認ダイアログ 本文) | app-share.js | ✓ |
| U527 | 非公開にしました | Unpublished | JS message/literal (非公開化成功トースト) | app-share.js | ✓ |
| U528 | 非公開化に失敗しました | Failed to unpublish | JS message/literal (非公開化失敗トースト) | app-share.js | ✓ |
| U529 | このキーはゲームの編集・公開に必要です。忘れずに控えておいてください。 | This key is required to edit or publish this game. Please save it. | HTML text node (SHAREモーダル エディットキー欄の案内文) | index.html | ✓ |
| U531 | このキーは、ゲームを編集したり\n公開を取り消すときに必要です。\n\nSHARE画面からも確認できるので\n忘れずに控えておいてください。 | This key is required to edit this game\nor to unpublish it.\n\nYou can also find it in the SHARE screen,\nso please keep it in a safe place. | JS message/literal (初回公開成功アラート 本文、改行あり) | app-share.js | ✓ |
| U540 | ゲームを公開する | Publish Game | HTML text node (公開モーダル タイトル) | index.html | ✓ |
| U541 | アーケードに登録 | Register to ARCADE | HTML text node (公開モーダル チェックボックスラベル) | index.html | ✓ |
| U542 | ゲームを公開する | Publish Game | HTML text node (公開モーダル 未公開時の主要CTA) | index.html | ✓ |
| U543 | 共有する | Share | HTML text node (公開モーダル 公開済み時 共有リンクへ遷移) | index.html | ✓ |
| U544 | ゲームをセーブする | Save Game | HTML text node (保存/エクスポート統合モーダル タイトル SAVEタップ) | index.html | ✓ |
| U545 | 同名のときは上書き保存されます | Same name will overwrite the existing project | HTML text node (保存モーダル 入力欄下の説明) | index.html | ✓ |
| U546 | エクスポート | Export | HTML text node (保存モーダル エクスポートボタン) | index.html | ✓ |
| U550 | ゲームデータ | Game Data | HTML text node (保存モーダル 入力欄ラベル) | index.html | ✓ |
| U551 | 「${name}」をけしますか？ | Delete "${name}"? | JS message/literal (開くモーダル 削除確認ダイアログ 見出し) | app-project.js | ✓ |
| U552 | この操作は取り消せません。 | This action cannot be undone. | JS message/literal (開くモーダル 削除確認ダイアログ 本文) | app-project.js | ✓ |
| U554 | このゲームを元に、他のユーザーが自由にアレンジできます | Others can freely remix your game | HTML text node (SHAREモーダル リミックスOK説明) | index.html | ✓ |
| U555 | みんなの公開ギャラリーに表示されます | Displayed in the public gallery | HTML text node (SHAREモーダル アーケード登録説明) | index.html | ✓ |
| U547 | ゲームを更新する | Update Game | JS message/literal (公開モーダル 公開済み時の主要CTA) | app-share.js | ✓ |
| U548 | コメントは{n}文字までです | Comment is limited to {n} characters | JS message/literal (ARCADEコメント上限超過トースト) | app-arcade-panel.js | ✓ |
| U549 | 改行は使えません | Line breaks are not allowed | JS message/literal (ARCADEコメント改行入力時トースト) | app-arcade-panel.js | ✓ |
| U556 | NEW RECORD! | NEW RECORD! | HTML text node (ハイスコアネーム入力モーダル タイトル・レインボー点滅) | index.html | - |
| U560 | SCORE | SCORE | HTML text node (ハイスコアネーム入力モーダル スコアラベル) | index.html | - |
| U561 | NO! | NO! | HTML text node (ハイスコアネーム入力 不適切語検知バッジ) | index.html | - |
| U557 | NAME | NAME | HTML text node (ハイスコアネーム入力モーダル 説明) | index.html | - |
| U558 | OK | OK | HTML text node (ハイスコアネーム入力モーダル 決定ボタン) | index.html | - |
| U559 | スキップ | Skip | HTML text node (ハイスコアネーム入力モーダル スキップボタン) | index.html | - |
| U570 | ▲このゲームをもとにゲームをつくる | ▲ Create a new game based on this one | HTML text node (リザルト画面 リミックスボタン補足説明) | index.html | ✓ |
| U580 | 使い方ガイド | How to Use | HTML text node (PLAY画面タイトル クリエイターモード マニュアルリンク) | index.html | ✓ |
| U581 | タイトルとクリエイター名がデフォルトのままです | Title and creator name are still default | JS (SHAREモーダル デフォルト値警告 メイン) | app-share.js | - |
| U582 | このまま公開してもよろしいですか？ | Publish anyway? | JS (SHAREモーダル デフォルト値警告 サブ) | app-share.js | - |
| U600 | ステージを縮小すると範囲外のデータが削除されます | Shrinking the stage will delete tiles and entities outside the new area | JS (STAGE設定 サイズ縮小 確認ダイアログ) | stage-settings.js | ✓ |
