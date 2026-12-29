# v2.5.5 · DSH 0.4.0-rc.1 兼容更新

- 安装范围：DSH 0.1.0-rc.6 至 0.4.0-rc.1（含区间预发布版），不自动放行 0.4.0-rc.2 或 0.4.0 正式版。
- 修复新版无描述的 Bash / PowerShell 工具姿态、折叠程序调用与会话结束占位导致的误判。
- 右键打开看板娘设置优先采用宿主原生导航，旧版菜单回退仍保留；去除不存在的 joy 立绘预加载。
- 验证：221 项回归测试通过；PR #48 提供 0.3.0-rc.4、0.3.0-rc.5、0.4.0-rc.1 的隔离 Web 实测记录。本次在 Windows 官方 Electron 0.4.0-rc.1 原地升级宿主并安装 2.5.5，确认唯一桌宠根节点、立绘显示以及右键原生设置面板正常。真实模型工具调用仅有自动化回归覆盖，其他 Electron 版本未逐一实测。

特别感谢 @baichuan335 的兼容性修复与测试（#48），以及 #46 的用户反馈。

## English

Compatibility through DSH 0.4.0-rc.1, improved tool-card recognition and native settings navigation with legacy fallback. All 221 regression tests passed. On Windows Electron 0.4.0-rc.1 we verified installation, one mascot root, sprite rendering and right-click Mascot settings. Live model tool calls and other Electron releases were not individually re-tested. Thanks to @baichuan335 for #48.
