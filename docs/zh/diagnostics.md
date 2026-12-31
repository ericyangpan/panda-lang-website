# JSON 诊断

通过诊断代码和类别识别错误。消息用于向人展示，措辞可能变化。

## 缺失能力声明 {#example}

将这个有意缺少声明的示例保存到 `broken.panda`，然后运行 `panda check broken.panda --json`。

```panda
fn main()
  do print(42)
```

第一条诊断包含以下字段。

```json
{
  "code": "E0501",
  "kind": "undeclared_effect",
  "missingEffects": ["Console"],
  "primary": { "file": "broken.panda", "startByte": 15, "endByte": 20 }
}
```

如果确实需要打印，在 `main` 内的语句前添加 `uses Console`。如果无需打印，可以移除这次交互，然后重新检查。

## 读取报告 {#report}

- `version` 是整数形式的报告格式版本，与编译器版本独立。读取版本 1 时可忽略额外的可选字段。
- 退出码 0 表示成功，1 表示失败。命令用法出错时退出码为 2，文本写入标准错误。
- 读取 `verify` 时检查 `ok`、`stages` 和各条测试结果。即使 `diagnostics` 数组为空，测试仍可能失败。

## 应用编辑 {#offsets}

范围从零开始，按 UTF-8 字节计数，结束位置不包含在内。使用 LF 换行时，示例中第 15 到 19 号字节对应 `print`。按各编辑标注的文件分组，校验源码版本，拒绝重叠编辑，并从较大字节偏移向前应用。
