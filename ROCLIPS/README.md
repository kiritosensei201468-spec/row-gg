# ROCLIPS

ROCLIPS is the ROW.GG desktop screen-capture application.

The source archive supplied for this integration is available in this conversation as **ROCLIPS-ROWGG-quest-integration-source.zip**. It excludes the bundled Python virtual environment and compiled build output.

## ROW.GG connection

1. Sign in to ROW.GG.
2. Open **Mini games → ROCLIPS Quests**.
3. Generate a one-time pairing code.
4. In ROCLIPS, open **Settings → ROW.GG account**, enter the code, and select **Connect**.

The pairing code expires after 10 minutes and can only be used once. The app stores its device token using Windows DPAPI. Quest rewards are calculated and credited by the ROW.GG server. The server checks the linked installation, event IDs, cooldowns and quest eligibility; activity details such as recording duration are reported by the desktop app.

## Build requirements

The desktop project targets .NET 8 for Windows. Open `Roclips.Desktop/Roclips.Desktop.csproj` on Windows with the .NET 8 SDK installed. This repository page is source information, not a signed installer.
