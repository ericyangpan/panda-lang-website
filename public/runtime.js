// Browser host for the three bundled Panda programs.
export async function execute(bytes, input = '') {
  const encoder = new TextEncoder()
  const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
  const stdin = encoder.encode(input)
  const lines = []
  const memory = (offset, length) =>
    new Uint8Array(instance.exports.memory.buffer, offset, length)
  const read = (offset, length) => decoder.decode(memory(offset, length))
  const unsupported = () => {
    throw new Error('Unsupported array transfer')
  }
  let pending
  const { instance } = await WebAssembly.instantiate(bytes, {
    panda: {
      stdin_size: () => stdin.length,
      stdin_copy: (p, n) => memory(p, n).set(stdin),
      print: (value) => lines.push(String(value)),
      print_text: (p, n) => lines.push(read(p, n)),
    },
    'panda.std': {
      'std.text.concat'(_a, _b, p, n, q, m) {
        pending = encoder.encode(read(p, n) + read(q, m))
        return [BigInt(pending.length), 0]
      },
      copy(p, n) {
        memory(p, n).set(pending)
        pending = undefined
      },
      next: unsupported,
      push: unsupported,
    },
  })
  const result = instance.exports._start()
  if (result) throw new Error('Panda program failed')
  return lines.join('\n')
}
