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
    }
  }

  addUsername(username) {
    username = username.toLowerCase().replace('@', '');
    if (!this.usernames.includes(username)) {
      this.usernames.push(username);
      console.log(`➕ Ditambahkan: @${username}`);
    }
  }

  removeUsername(username) {
    username = username.toLowerCase().replace('@', '');
    this.usernames = this.usernames.filter(u => u !== username);
    delete this.liveStatus[username];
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
      const isLive = await this._checkViaProfilePage(username);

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

  _checkViaProfilePage(username) {
    return new Promise((resolve) => {
      const options = {
        hostname: 'www.tiktok.com',
        path: `/@${username}?lang=id-ID`,
        method: 'GET',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Linux; Android 11; Pixel 5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.6099.210 Mobile Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'id-ID,id;q=0.9',
          'Accept-Encoding': 'identity',
          'Cache-Control': 'no-cache',
        },
      };

      const req = https.request(options, (res) => {
        let body = '';
        res.on('data', chunk => {
          body += chunk;
          if (body.length > 500000) req.destroy();
        });

        res.on('end', () => {
          try {
            // Cari semua keyword yang mengandung "live" untuk debug
            const liveKeywords = [];
            const searchTerms = ['live', 'Live', 'LIVE', 'roomId', 'liveRoom', 'isLive', 'liveStatus', 'liveNow', 'badge'];
            for (const term of searchTerms) {
              if (body.includes(term)) liveKeywords.push(term);
            }
            console.log(`   [DEBUG] keyword ditemukan: ${liveKeywords.join(', ') || 'tidak ada'}`);

            // Cetak 500 karakter di sekitar kata "live" pertama yang ditemukan
            const liveIdx = body.toLowerCase().indexOf('"islive"');
            if (liveIdx !== -1) {
              console.log(`   [DEBUG] konteks isLive: ${body.substring(liveIdx, liveIdx + 100)}`);
            }

            const roomIdx = body.indexOf('"roomId"');
            if (roomIdx !== -1) {
              console.log(`   [DEBUG] konteks roomId: ${body.substring(roomIdx, roomIdx + 100)}`);
            }

            const liveStatusIdx = body.indexOf('"liveStatus"');
            if (liveStatusIdx !== -1) {
              console.log(`   [DEBUG] konteks liveStatus: ${body.substring(liveStatusIdx, liveStatusIdx + 100)}`);
            }

            // Cek indikator
            const indicators = [
              '"isLiveNow":true',
              '"isLiveBroadcasting":true',
              '"liveRoomId"',
              '"roomId":"',
              '"liveStatus":1',
              '"liveStatus": 1',
              'LIVE_BADGE',
              '"isLive":true',
              '"isLive": true',
            ];

            const found = indicators.filter(i => body.includes(i));
            console.log(`   [DEBUG] indikator cocok: ${found.length > 0 ? found.join(', ') : 'tidak ada'}`);

            resolve(found.length > 0);
          } catch (e) {
            console.log(`   [DEBUG] error: ${e.message}`);
            resolve(false);
          }
        });
      });

      req.on('error', (err) => { resolve(false); });
      req.setTimeout(15000, () => { req.destroy(); resolve(false); });
      req.end();
    });
  }

  _sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = TikTokMonitor;
