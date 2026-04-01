const https = require('https');

class TikTokMonitor {
  constructor(usernames = []) {
    this.usernames = [...usernames];
    this.liveStatus = {};
    this.intervalId = null;
    this.checkIntervalMs = parseInt(process.env.CHECK_INTERVAL_MS) || 60000;
    this.callback = null;
  }

  start(onLiveCallback) {
    this.callback = onLiveCallback;
    console.log(`⏱️  Interval pengecekan: setiap ${this.checkIntervalMs / 1000} detik`);
    this._runCheck();
    this.intervalId = setInterval(() => this._runCheck(), this.checkIntervalMs);
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      console.log('⏹️  Monitoring dihentikan.');
    }
  }

  addUsername(username) {
    username = username.toLowerCase().replace('@', '');
    if (!this.usernames.includes(username)) {
      this.usernames.push(username);
      console.log(`➕ Ditambahkan ke pantauan: @${username}`);
    }
  }

  removeUsername(username) {
    username = username.toLowerCase().replace('@', '');
    this.usernames = this.usernames.filter(u => u !== username);
    delete this.liveStatus[username];
    console.log(`➖ Dihapus dari pantauan: @${username}`);
  }

  getUsernames() {
    return [...this.usernames];
  }

  async _runCheck() {
    if (this.usernames.length === 0) return;
    console.log(`🔍 Mengecek ${this.usernames.length} akun... [${new Date().toLocaleTimeString('id-ID')}]`);
    for (const username of this.usernames) {
      await this._checkUser(username);
      await this._sleep(3000);
    }
  }

  async _checkUser(username) {
    try {
      const isLive = await this._checkViaWebcast(username);

      if (isLive && !this.liveStatus[username]) {
        this.liveStatus[username] = true;
        console.log(`🔴 @${username} LIVE!`);
        if (this.callback) {
          await this.callback({ username, title: '', avatar: '', viewerCount: 0 });
        }
      } else if (!isLive && this.liveStatus[username]) {
        this.liveStatus[username] = false;
        console.log(`⚫ @${username} sudah tidak live.`);
      } else {
        console.log(`   @${username}: ${isLive ? '🔴 Live' : '⚫ Offline'}`);
      }
    } catch (err) {
      console.error(`⚠️  Gagal cek @${username}: ${err.message}`);
    }
  }

  _checkViaWebcast(username) {
    return new Promise((resolve) => {
      const options = {
        hostname: 'www.tiktok.com',
        path: `/api/live/detail/?aid=1988&uniqueId=${username}`,
        method: 'GET',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Referer': 'https://www.tiktok.com/',
          'Accept': 'application/json, text/plain, */*',
          'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8',
          'Cache-Control': 'no-cache',
        },
      };

      const req = https.request(options, (res) => {
        let body = '';
        res.on('data', chunk => (body += chunk));
        res.on('end', () => {
          try {
            console.log(`   [DEBUG] @${username} status: ${res.statusCode}`);
            console.log(`   [DEBUG] @${username} body: ${body.substring(0, 300)}`);

            const json = JSON.parse(body);
            const liveRoomInfo = json?.liveRoomInfo || json?.data?.liveRoomInfo || json?.data;
            const status = liveRoomInfo?.status;
            const isLive = status === 2 || json?.liveStatus === 1;

            resolve(isLive);
          } catch (e) {
            console.log(`   [DEBUG] parse error: ${e.message}, body: ${body.substring(0, 200)}`);
            resolve(false);
          }
        });
      });

      req.on('error', (err) => { console.error(`[DEBUG] error: ${err.message}`); resolve(false); });
      req.setTimeout(10000, () => { req.destroy(); resolve(false); });
      req.end();
    });
  }

  _sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = TikTokMonitor;
