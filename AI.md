# 畀 AI：由 Business Status 截圖到排線比較

除咗排線，如果你仲有銷售單、獎金單或每日／每週更新，先睇 [單據、佣金同月帳指引](AI-MONTHLY.md)。Business Status 係月內累計，唔可以將今次同上次快照加埋。

可直接貼呢句畀 AI：「跟呢份 AI.md 讀我提供嘅 Business Status 截圖，先核對數值和固定戶口關係，再執行排線搜尋，列現有收入、最佳已驗證擺位、收益差額和限制。唔好猜缺漏數字，唔好將截圖上傳 GitHub。」

1. 讀每張圖嘅 Current Account ID、Personal、VIP、Branch Account ID、Current Month’s eVolume。同一戶口跨頁可合併；相同分支重複記錄只計一次，有矛盾請人核對，唔好取大或當零。避免公開或記錄完整 BO 號。
2. 以父戶口分支欄、實際子戶口 ID 及已確認嘅 A／B 關係建立固定戶口樹；唔好靠張數估 Plan。父頁嘅固定子戶口總數只用嚟核對，唔可以再當普通分支入數。子戶口已再加總時唔好重複加。截圖缺戶、睇唔清、合計不一致，就列出需要核對嘅欄位，唔好報最佳。
3. 對照 README 將固定戶口映射為角色。為每條普通分支用匿名 ID（P1、P2…）；原位置放 zone，限制用 allowedZones。分支唔肯定可搬，就鎖定或先問。唔可以任意移動固定戶口，唔可以假設分支可合併。
4. 寫好暫存 JSON，先按原擺法用 node cli.mjs calc 資料.json，再用 node cli.mjs optimize 資料.json。僅當合併已確認合法才加 --merge。原有支援選擇不明時，`current` 同 `changeHKD` 都係 `null`，`currentScenarios` 係假設情境，唔係實際收益。`supportApplied` 先係真正獲支援嘅戶口。若受搜尋上限截斷，可用 engine.mjs 增加 limit（最多 100 萬）或收窄已核准範圍，再試。
5. 回覆 1–3 個方案：每條分支應該放邊、有冇合併／指定額外 15、各戶符合資格與否、BPI／EI、預計總額、對比同一基準嘅差額。冇完整基準就唔報差額。`complete:false` 只可以講「暫時試到最高」。任何排線只作建議，唔幫人提交實際搬線。
6. 5000EV 未獲確認。必須講未支援，請提供正式或已核對嘅戶口樹、獎金／資格、有冇跨組支援和一組已知結果；唔好套其他 Plan。
