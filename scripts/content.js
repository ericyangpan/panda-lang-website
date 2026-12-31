import { catalog, program } from './examples.js'

export const github = 'https://github.com/panda-prime/panda'
const tooling = 'https://github.com/ericyangpan/panda-lang-tooling'
const website = 'https://github.com/ericyangpan/panda-lang-website'

// Keep the three introductory fragments tied to a tested source file.
const square = program('demos', 'square').split('\n')
const signature = square[0]
const failure = square.find((line) => line.startsWith('  fails ')).trim()
const capability = square.find((line) => line.startsWith('  uses ')).trim()

export const english = {
  title: 'Panda — The Panda Programming Language',
  nav: ['Overview', 'Examples', 'Language guide', 'FAQ'],
  theme: 'Dark mode',
  switch: '中文',
  intro:
    'A statically typed programming language for people to read, agents to write, and compilers to verify.',
  try: 'Try Panda',
  guide: 'Language guide',
  status: 'Developer preview',
  run: 'Run',
  plainText: 'Plain text',
  copy: 'Copy code',
  copied: 'Copied',
  input: 'Input',
  output: 'Output',
  ready: 'Run the example to see the output.',
  failed:
    'Could not run this example. Check your connection and WebAssembly support.',
  choose: 'Example files',
  notes: [
    'Enter a name and run the program. It reads your input, joins two strings, and prints a greeting.',
    'The square of 12 fits in an Int. The square of Int.max does not. The caller handles both outcomes.',
    'A for loop visits each fruit in order. Each call to print writes a new line.',
  ],
  lessons: [
    [
      'Read a signature',
      signature,
      'The parameter x is a signed 64-bit integer. The underscore lets you call the function as <code>square(12)</code>. The arrow gives the return type.',
    ],
    [
      'Handle a failure',
      failure,
      'Multiplication can overflow. The <code>try</code> in square passes that failure to its caller. A <code>match</code> lets the caller handle <code>Ok</code> and <code>Err</code> separately.',
    ],
    [
      'Declare a capability',
      capability,
      'A function that prints a value needs the Console capability. The <code>do</code> in <code>do print(value)</code> marks the interaction. The compiler checks that the caller has declared it.',
    ],
  ],
  faq: [
    [
      'Where can Panda programs run?',
      'Panda compiles to WebAssembly and native executables. Each example here runs as WebAssembly in your browser. Your input stays on your device.',
    ],
    [
      'How do coding agents use Panda?',
      'Agents use the <a href="/docs/agents/#version">workspace compiler</a> to check the version and look up function contracts. <code>panda check --json</code> reports missing capabilities and unhandled failures.',
    ],
    [
      'Can I install Panda?',
      `If you have a verified kit for your platform, <a href="/docs/projects/#install">check the installed version</a> with <code>panda --version</code>. The browser examples need no installation. They use Panda ${catalog.compiler} and <code>.panda</code> files. Panda 0.19.0 uses <code>.pnd</code> and lacks some of the APIs shown here.`,
    ],
    [
      'Is Panda open source?',
      `Yes. The <a href="${github}">compiler</a>, <a href="${tooling}">editor tools</a> and <a href="${website}">website, docs and examples</a> are available on GitHub under the <a href="/LICENSE.txt" rel="license">MIT License</a>.`,
    ],
  ],
  top: 'Back to top',
}

export const chinese = {
  title: 'Panda 编程语言',
  nav: ['概览', '示例', '语言指南', '常见问题'],
  theme: '深色模式',
  switch: 'English',
  intro: 'Panda 是一门静态类型编程语言，方便人阅读、智能体编写、编译器验证。',
  try: '试用 Panda',
  guide: '语言指南',
  status: '开发预览',
  run: '运行',
  plainText: '纯文本',
  copy: '复制代码',
  copied: '已复制',
  input: '输入',
  output: '输出',
  ready: '运行示例后，结果会显示在这里。',
  failed: '无法运行示例，请检查网络连接和浏览器对 WebAssembly 的支持。',
  choose: '示例文件',
  notes: [
    '输入名字并运行程序。程序会读取输入，拼接两个字符串，然后打印问候语。',
    '12 的平方在 Int 表示范围内，Int.max 的平方则超出范围。调用方分别处理这两种结果。',
    'for 循环按顺序遍历水果名称。每次调用 print 都会打印一行。',
  ],
  lessons: [
    [
      '读懂函数签名',
      signature,
      '参数 x 是一个 64 位有符号整数。下划线表示调用时可以省略参数名，直接写 <code>square(12)</code>。箭头后面是返回类型。',
    ],
    [
      '处理失败',
      failure,
      '整数乘法可能溢出。square 里的 <code>try</code> 把失败传给调用方，调用方用 <code>match</code> 分别处理 <code>Ok</code> 和 <code>Err</code>。',
    ],
    [
      '声明所需能力',
      capability,
      '打印内容需要 Console 能力。<code>do print(value)</code> 中的 <code>do</code> 标记了这次交互。编译器会检查调用方是否声明了所需能力。',
    ],
  ],
  faq: [
    [
      'Panda 程序可以在哪里运行？',
      'Panda 可以编译成 WebAssembly 和原生可执行文件。本站示例以 WebAssembly 形式在浏览器中运行，输入内容只保留在你的设备上。',
    ],
    [
      '编程智能体如何使用 Panda？',
      '智能体通过<a href="/zh/docs/agents/#version">工作区的编译器</a>核对版本、查询函数契约。<code>panda check --json</code> 会报告缺少能力声明、未处理失败等问题。',
    ],
    [
      '现在可以安装 Panda 吗？',
      `若已有适合你平台且经过验证的开发包，安装后请用 <code>panda --version</code> <a href="/zh/docs/projects/#install">核对版本</a>。浏览器示例无需安装，使用 Panda ${catalog.compiler} 和 <code>.panda</code> 文件。Panda 0.19.0 使用 <code>.pnd</code>，缺少部分示例所需的接口。`,
    ],
    [
      'Panda 开源吗？',
      `Panda 的<a href="${github}">编译器</a>、<a href="${tooling}">编辑器工具</a>和<a href="${website}">官网、文档与示例</a>均已在 GitHub 开源，采用 <a href="/LICENSE.txt" rel="license">MIT 许可证</a>。`,
    ],
  ],
  top: '回到顶部',
}
