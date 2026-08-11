const { app } = require("electron");
const https = require("https");
const fs = require("fs");
const path = require("path");

class UpdateService {
  constructor() {
    this.currentVersion = app.getVersion();
    this.updateInfo = null;
    this.githubRepo = "your-username/hyperfamily-branch-monitor"; // Update this
  }

  /**
   * Check for updates on GitHub
   */
  async checkForUpdates() {
    return new Promise((resolve, reject) => {
      const options = {
        hostname: "api.github.com",
        path: `/repos/${this.githubRepo}/releases/latest`,
        method: "GET",
        headers: {
          "User-Agent": "HyperFamily-Branch-Monitor",
        },
      };

      https
        .get(options, (res) => {
          let data = "";

          res.on("data", (chunk) => {
            data += chunk;
          });

          res.on("end", () => {
            try {
              const release = JSON.parse(data);
              const latestVersion = release.tag_name.replace("v", "");

              this.updateInfo = {
                currentVersion: this.currentVersion,
                latestVersion,
                hasUpdate:
                  this.compareVersions(latestVersion, this.currentVersion) > 0,
                downloadUrl: release.assets[0]?.browser_download_url,
                releaseNotes: release.body,
                publishedAt: release.published_at,
              };

              resolve(this.updateInfo);
            } catch (error) {
              reject(error);
            }
          });
        })
        .on("error", reject);
    });
  }

  /**
   * Compare version numbers
   */
  compareVersions(v1, v2) {
    const parts1 = v1.split(".").map(Number);
    const parts2 = v2.split(".").map(Number);

    for (let i = 0; i < Math.max(parts1.length, parts2.length); i++) {
      const part1 = parts1[i] || 0;
      const part2 = parts2[i] || 0;

      if (part1 > part2) return 1;
      if (part1 < part2) return -1;
    }

    return 0;
  }

  /**
   * Download update
   */
  async downloadUpdate(onProgress) {
    if (!this.updateInfo || !this.updateInfo.hasUpdate) {
      throw new Error("No update available");
    }

    return new Promise((resolve, reject) => {
      const downloadPath = path.join(
        app.getPath("temp"),
        "hyperfamily-update.exe",
      );
      const file = fs.createWriteStream(downloadPath);

      https
        .get(this.updateInfo.downloadUrl, (response) => {
          const totalSize = parseInt(response.headers["content-length"], 10);
          let downloadedSize = 0;

          response.on("data", (chunk) => {
            downloadedSize += chunk.length;
            const progress = (downloadedSize / totalSize) * 100;

            if (onProgress) {
              onProgress(progress);
            }
          });

          response.pipe(file);

          file.on("finish", () => {
            file.close();
            resolve(downloadPath);
          });
        })
        .on("error", (error) => {
          fs.unlink(downloadPath, () => {});
          reject(error);
        });
    });
  }

  /**
   * Install update and restart
   */
  async installUpdate(installerPath) {
    const { exec } = require("child_process");

    return new Promise((resolve, reject) => {
      exec(`"${installerPath}" /S`, (error) => {
        if (error) {
          reject(error);
          return;
        }

        // Quit app to allow installer to run
        app.quit();
        resolve();
      });
    });
  }
}

module.exports = UpdateService;
