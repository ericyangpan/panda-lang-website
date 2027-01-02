# 记录与接口

记录保存相关字段。接口描述调用方可以向不同类型请求的行为。

## 为书提供标签 {#label}

{{demo:labels}}

`Book(title: "Panda")` 构造一个值。`@title` 读取当前实例的字段。`show` 可以打印任何显式实现 `Label` 的类型提供的标签。

## 选择行为 {#extend}

`type` 定义数据。`extend Book` 添加普通实例方法，`extend type Book` 添加工厂等类型级操作，`extend Book as Label` 声明接口实现。仅有签名相同的方法不会自动满足接口。

同一个记录的字段和普通实例方法不能重名。同时声明 `meter.count` 和 `meter.count()` 会触发 `E0202`。修改方法名可以保留构造字段名和 JSON 键。类型方法 `Meter.count()` 和显式接口视图 `(meter as Counter).count()` 的接收者不同，可以与该字段共存。

## 保留具体类型 {#bound}

`T: Label` 是泛型约束。函数内可以使用该约束提供的操作，同时保留 `T` 的具体类型。要把不同实现存放在一起，可以用 `as Label` 转换各个值，再使用 `Array[Label]`。

声明 `alias Face = Label` 后，`book as Face`、`T: Face` 和 `extend Book as Face` 都指向同一个 `Label` 接口。分别用两个名字实现它会报重复声明。别名不能拥有方法，也不能让类型级接口变成运行时的值。
