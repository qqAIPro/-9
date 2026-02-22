<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8">
    <title>Advanced Spam Dashboard</title>
    <style>
        body { background: #121212; color: #e0e0e0; font-family: 'Segoe UI', sans-serif; display: flex; justify-content: center; padding: 20px; }
        .box { background: #1e1e1e; border: 1px solid #333; padding: 25px; border-radius: 12px; width: 450px; box-shadow: 0 10px 30px rgba(0,0,0,0.5); }
        h2 { color: #5865f2; text-align: center; margin-bottom: 20px; }
        label { font-size: 12px; color: #888; display: block; margin-top: 10px; }
        input, textarea { width: 100%; margin: 5px 0 15px 0; background: #2b2b2b; color: #fff; border: 1px solid #444; padding: 10px; border-radius: 5px; box-sizing: border-box; }
        .btn-group { display: flex; gap: 10px; }
        button { flex: 1; padding: 12px; border: none; border-radius: 5px; cursor: pointer; font-weight: bold; transition: 0.2s; }
        .start { background: #5865f2; color: white; }
        .start:hover { background: #4752c4; }
        .stop { background: #ed4245; color: white; }
        .leave { background: #3ba55c; color: white; margin-top: 10px; width: 100%; }
        #log { margin-top: 20px; font-family: monospace; font-size: 11px; color: #00ff00; background: #000; padding: 10px; border-radius: 5px; height: 150px; overflow-y: auto; border: 1px solid #333; }
    </style>
</head>
<body>
    <div class="box">
        <h2>スパム・ダッシュボード</h2>
        
        <label>USER TOKEN</label>
        <input type="password" id="token" placeholder="MTQ2..." value="">
        
        <label>TARGET ID (Channel or Server)</label>
        <input type="text" id="targetId" placeholder="1234567890...">
        
        <label>MESSAGE / POLL TITLE</label>
        <textarea id="message" rows="2">!666help @everyone</textarea>
        
        <label>SPEED (間隔: ミリ秒) ※100=0.1秒</label>
        <input type="number" id="speed" value="500">

        <div class="btn-group">
            <button class="start" onclick="startAction('spam')">通常スパム</button>
            <button class="start" onclick="startAction('poll')">投票スパム</button>
        </div>
        <button class="stop" onclick="stopAction()">全動作停止</button>
        <button class="leave" onclick="leaveServer()">サーバー退出</button>

        <div id="log">> システム待機中...</div>
    </div>

    <script>
        let running = false;

        async function startAction(type) {
            if(running) return;
            const token = document.getElementById('token').value;
            const id = document.getElementById('targetId').value;
            const msg = document.getElementById('message').value;
            const speed = parseInt(document.getElementById('speed').value);
            const log = document.getElementById('log');

            if(!token || !id) return alert("トークンとIDを入力しろ");
            running = true;
            log.innerHTML += `> ${type.toUpperCase()}開始...速度: ${speed}ms<br>`;

            while(running) {
                let body = { content: msg };
                
                // 投票スパムモードの場合のデータ構造
                if(type === 'poll') {
                    body.poll = {
                        question: { text: msg },
                        answers: [{ poll_media: { text: "最高" } }, { poll_media: { text: "最高" } }],
                        duration: 1,
                        allow_multiselect: false
                    };
                }

                try {
                    const res = await fetch(`https://discord.com/api/v9/channels/${id}/messages`, {
                        method: 'POST',
                        headers: { 'Authorization': token, 'Content-Type': 'application/json' },
                        body: JSON.stringify(body)
                    });

                    if(res.status === 201) {
                        log.innerHTML += `[成功] 送信完了<br>`;
                    } else if(res.status === 429) {
                        const data = await res.json();
                        log.innerHTML += `<span style="color:orange">[制限] ${data.retry_after}秒待機</span><br>`;
                        await new Promise(r => setTimeout(r, data.retry_after * 1000));
                    } else {
                        log.innerHTML += `<span style="color:red">[エラー] ${res.status}</span><br>`;
                        running = false;
                    }
                } catch (e) {
                    log.innerHTML += `<span style="color:red">[通信失敗] CORS制限の可能性あり</span><br>`;
                    running = false;
                }
                log.scrollTop = log.scrollHeight;
                await new Promise(r => setTimeout(r, speed));
            }
        }

        async function leaveServer() {
            const token = document.getElementById('token').value;
            const id = document.getElementById('targetId').value;
            if(!confirm("本当にこのサーバーから退出するか？")) return;
            
            const res = await fetch(`https://discord.com/api/v9/users/@me/guilds/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': token }
            });
            alert(res.status === 204 ? "退出成功" : "失敗: IDがサーバーIDか確認しろ");
        }

        function stopAction() { running = false; document.getElementById('log').innerHTML += "> 停止した。<br>"; }
    </script>
</body>
</html>