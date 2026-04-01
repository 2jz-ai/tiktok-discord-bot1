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

  /**
   * Cek live via halaman profil TikTok
   * Lebih reliable karena tidak butuh parameter tambahan
   */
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
          'Pragma': 'no-cache',
        },
      };

      const req = https.request(options, (res) => {
        let body = '';

        // Batasi pembacaan agar tidak terlalu berat
        res.on('data', chunk => {
          body += chunk;
          if (body.length > 500000) req.destroy(); // stop setelah 500KB
        });

        res.on('end', () => {
          try {
            console.log(`   [DEBUG] @${username} status HTTP: ${res.statusCode}, panjang body: ${body.length}`);

            // Indikator live dari halaman profil
            const indicators = [
              '"isLiveNow":true',
              '"liveRoomId"',
              '"isLiveBroadcasting":true',
              'LIVE_BADGE',
              '"roomId":"',
              '"liveStatus":1',
              '/live"',
            ];

            const isLive = indicators.some(indicator => body.includes(indicator));

            // Log indikator yang ditemukan
            const found = indicators.filter(i => body.includes(i));
            console.log(`   [DEBUG] @${username} indikator live ditemukan: ${found.length > 0 ? found.join(', ') : 'tidak ada'}`);

            resolve(isLive);
          } catch (e) {
            console.log(`   [DEBUG] @${username} error: ${e.message}`);
            resolve(false);
          }
        });
      });

      req.on('error', (err) => {
        console.error(`   [DEBUG] @${username} request error: ${err.message}`);
        resolve(false);
      });

      req.setTimeout(15000, () => {
        req.destroy();
        console.log(`   [DEBUG] @${username} timeout`);
        resolve(false);
      });

      req.end();
    });
  }

  _sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = TikTokMonitor;
