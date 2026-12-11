# 日志调试与分析

使用 `xunlei.logger` 记录关键输入、分支和异常，复现后由 Agent 读取日志定位问题；修复后对照新日志与实际结果验证。

## 记录日志

页面和事件脚本均可使用 `xunlei.logger.debug/info/warn/error`，同步调用，无需额外权限。`debug` 仅本地加载的开发微应用输出，正式安装排查使用 `info` 及以上级别。对象和 `Error` 可直接传入。

排查问题时，按需记录相关输入、运行状态、处理结果和异常，具体内容根据当前问题决定。

## 定位日志目录

根据运行迅雷的宿主系统选择查询方式，具体工具由 Agent 决定：

- **Windows**：读取 `HKCR\thunderx\shell\open\command` 的默认值，解析迅雷可执行文件路径。日志根目录为可执行文件所在目录的 `../profiles/miniapp/logs/session`。例如程序为 `X:\Thunder\program\thunder.exe`，日志位于 `X:\Thunder\profiles\miniapp\logs\session`。
- **macOS**：数据目录为运行用户的 `~/Library/Application Support/thunder/profiles/miniapp/`，数据库为该目录下的 `miniapps.sqlite`，日志根目录为该目录下的 `logs/session/`。

目录不存在或日志未更新时，核对实际运行的客户端、用户和数据目录。

## 读取与分析

Agent 按以下顺序确定微应用的 `identity`：

1. **优先查安装记录**：只读打开 `profiles/miniapp/miniapps.sqlite`，它与 `logs` 目录同级。在 `miniapps` 表中，用实际加载目录的绝对真实路径（例如项目的 `dist`）与 `root` 精确匹配，读取 `identity`，查询逻辑为 `SELECT identity FROM miniapps WHERE root = ?`。查询成功但未匹配时，先核对加载目录及应用是否已加载。
2. **读取失败再回退**：从日志根目录的 `frame.log`，结合应用名和本次加载、打开时间查找对应 `identity`。有多条同名应用记录且无法区分时，说明尚未确定，不猜选一个目录。

确定后读取对应日志。两端目录结构相同，目录名与应用内的 `xunlei.info.identity` 一致，不使用应用名称或安装记录的数字 ID：

| 相对路径 | 用途 |
| --- | --- |
| `<identity>/ui.log` | 页面日志 |
| `<identity>/event.log` | 事件脚本日志 |
| `frame.log` | 引擎加载、打开和事件调度日志 |

Agent 读取该微应用的对应日志，结合复现时间和业务信息定位问题。应用日志未出现时，检查日志级别并查看 `frame.log`；文件通常在首次写入时才创建。

**引擎初始化会清空 `logs/session`，卸载会清理对应应用日志。** 复现后及时读取，需要跨重启比较时先保存相关片段。交付说明实际读取的文件、定位依据及验证结果。
