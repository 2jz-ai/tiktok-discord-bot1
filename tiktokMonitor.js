const https = require('https');

class TikTokMonitor {
  constructor(usernames = []) {
    this.usernames = [...usernames];
    this.liveStatus = {}; // { username: true/false }
    this.intervalId = null;
    this.checkIntervalMs = parseInt(process.env.CHECK_INTERVAL_MS) || 60000;
    this.callback = null;
  }

  /**
   * Mulai monitoring secara berkala
   * @param {Function} onLiveCallback - dipanggil saat ada yang live
   */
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
      await this._sleep(2000); // jeda antar request agar tidak kena rate-limit
    }
  }

  async _checkUser(username) {
    try {
      const data = await this._fetchTikTokLiveStatus(username);

      if (data.isLive && !this.liveStatus[username]) {
        // Baru saja mulai live
        this.liveStatus[username] = true;
        console.log(`🔴 @${username} LIVE!`);
        if (this.callback) {
          await this.callback({
            username,
            title: data.title || '',
            avatar: data.avatar || '',
            viewerCount: data.viewerCount || 0,
          });
        }
      } else if (!data.isLive && this.liveStatus[username]) {
        // Live sudah selesai
        this.liveStatus[username] = false;
        console.log(`⚫ @${username} sudah tidak live.`);
      } else {
        console.log(`   @${username}: ${data.isLive ? '🔴 Live' : '⚫ Offline'}`);
      }
    } catch (err) {
      console.error(`⚠️  Gagal cek @${username}: ${err.message}`);
    }
  }

  /**
   * Fetch status live TikTok menggunakan endpoint publik.
   * Metode ini mengambil halaman profil dan memeriksa indikator live.
   */
  _fetchTikTokLiveStatus(username) {
    return new Promise((resolve, reject) => {
      const url = `https://www.tiktok.com/@${username}/live`;
      const options = {
        hostname: 'www.tiktok.com',
        path: `/@${username}/live`,
        method: 'GET',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xhtml+xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
          'Accept-Encoding': 'identity',
          'Cache-Control': 'no-cache',
        },
      };

      const req = https.request(options, (res) => {
        let body = '';
        res.on('data', chunk => (body += chunk));
        res.on('end', () => {
          try {
            // Cek tanda-tanda live dari HTML
            const isLive =
              body.includes('"statusCode":0') ||
              body.includes('"liveStatus":1') ||
              body.includes('"isLiveroom":true') ||
              (body.includes('/live') && body.includes('"liveRoomInfo"'));

            // Coba ambil judul stream
            const titleMatch = body.match(/"title":"([^"]+)"/);
            const title = titleMatch ? titleMatch[1] : '';

            // Coba ambil avatar
            const avatarMatch = body.match(/"avatarThumb":"([^"]+)"/);
            const avatar = avatarMatch ? avatarMatch[1].replace(/\\/g, '') : '';

            resolve({ isLive, title, avatar });
          } catch (e) {
            resolve({ isLive: false, title: '', avatar: '' });
          }
        });
      });

      req.on('error', reject);
      req.setTimeout(10000, () => {
        req.destroy();
        reject(new Error('Request timeout'));
      });
      req.end();
    });
  }

  _sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = TikTokMonitor;
