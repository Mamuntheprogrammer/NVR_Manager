# NVR Manager Pro

An Electron application with React and TypeScript for monitoring and managing Network Video Recorders.

## Recommended IDE Setup

- [VSCode](https://code.visualstudio.com/) + [ESLint](https://marketplace.ide.com/items?itemName=dbaeumer.vscode-eslint) + [Prettier](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode)

## Prerequisites

- **Node.js** >= 20.x
- **npm** >= 10.x

## Build for Windows

> **Important:** Native modules like `better-sqlite3` are platform-specific. You **must build on Windows** (or use Docker cross-compilation) for the installer to work on Windows.

### Method 1: Build on Windows (Recommended)

1. Install **Node.js** on your Windows machine from [nodejs.org](https://nodejs.org/)
2. Open **PowerShell** or **Command Prompt** as Administrator and install build tools:

```powershell
npm install --global windows-build-tools
```

3. Clone or copy the project to your Windows machine, then:

```powershell
npm install
npm run build:win
```

The installer will be generated in the `dist/` folder.

### Method 2: Cross-compile from Linux using Docker

```bash
npm run build && npx electron-builder --win --x64
```

This uses the `electronuserland/builder:wine` Docker image automatically.

## Development

```bash
npm run dev
```

## Build for other platforms

```bash
# For macOS
npm run build:mac

# For Linux
npm run build:linux
```
