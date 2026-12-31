# 函数与参数标签

函数签名说明调用的写法、接受的值和成功时的返回类型。

## 调用函数 {#call}

{{demo:calls}}

`_ x` 表示第一个参数按位置传入。`than y` 让调用方写 `than:`，函数体内用 `y`。`if` 的两个分支都产生 `Int`。最后一个表达式给出返回值，这里是 `8`。

## 对应参数标签 {#labels}

| 形参 | 调用时 | 函数体内 |
| --- | --- | --- |
| `width: Int` | `width: 8` | `width` |
| `_ width: Int` | `8` | `width` |
| `to width: Int` | `to: 8` | `width` |
| `mut width: Int` | `width: mut size` | `width` |

实参按声明顺序传入。可变实参需要可写位置，同一次调用中的两个写入范围不能重叠。

## 返回值 {#return}

单个表达式可以写在 `=>` 后，例如 `fn identity(_ n: Int) -> Int => n`。省略返回类型通常表示 `Unit`。以 `?` 结尾的谓词成功时返回 `Bool`，也可以声明失败。
