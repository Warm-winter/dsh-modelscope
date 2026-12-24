import yauzl from 'yauzl'

export class ArchiveError extends Error {
  constructor(message) {
    super(message)
    this.name = 'ArchiveError'
  }
}

const MAX_ENTRIES = 500
const MAX_FILE_BYTES = 8 * 1024 * 1024
const MAX_TOTAL_BYTES = 40 * 1024 * 1024

function safeEntryName(raw) {
  if (typeof raw !== 'string' || !raw || raw.includes('\0') || raw.includes('\\')) throw new ArchiveError('技能包包含不安全的文件名。')
  if (raw.startsWith('/') || /^[A-Za-z]:/.test(raw)) throw new ArchiveError('技能包包含绝对路径。')
  const parts = raw.split('/').filter((part) => part && part !== '.')
  if (parts.some((part) => part === '..')) throw new ArchiveError('技能包包含目录穿越路径。')
  return parts.join('/')
}

export async function extractZip(buffer, { maxEntries = MAX_ENTRIES, maxFileBytes = MAX_FILE_BYTES, maxTotalBytes = MAX_TOTAL_BYTES } = {}) {
  const archive = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer)
  return new Promise((resolve, reject) => {
    yauzl.fromBuffer(archive, { lazyEntries: true, decodeStrings: true, validateEntrySizes: true }, (error, zip) => {
      if (error || !zip) return reject(new ArchiveError('技能包不是有效的 ZIP 文件。'))
      const files = new Map()
      let count = 0
      let total = 0
      let settled = false
      const fail = (err) => {
        if (settled) return
        settled = true
        zip.close()
        reject(err instanceof ArchiveError ? err : new ArchiveError('无法读取技能包。'))
      }
      zip.on('error', () => fail(new ArchiveError('技能包已损坏。')))
      zip.on('end', () => {
        if (settled) return
        settled = true
        resolve(files)
      })
      zip.on('entry', (entry) => {
        try {
          count += 1
          if (count > maxEntries) throw new ArchiveError('技能包文件数量超过限制。')
          const name = safeEntryName(entry.fileName)
          const mode = (entry.externalFileAttributes >>> 16) & 0xffff
          if ((mode & 0o170000) === 0o120000) throw new ArchiveError('技能包包含符号链接，已拒绝安装。')
          if ((entry.generalPurposeBitFlag & 1) !== 0) throw new ArchiveError('技能包包含加密文件，已拒绝安装。')
          if (!name || entry.fileName.endsWith('/')) {
            zip.readEntry()
            return
          }
          if (entry.uncompressedSize > maxFileBytes) throw new ArchiveError('技能包中的单个文件过大。')
          if (entry.uncompressedSize > 1024 * 1024 && entry.compressedSize > 0 && entry.uncompressedSize / entry.compressedSize > 200) {
            throw new ArchiveError('技能包压缩比例异常，已拒绝安装。')
          }
          total += entry.uncompressedSize
          if (total > maxTotalBytes) throw new ArchiveError('技能包解压后超过大小限制。')
          zip.openReadStream(entry, (streamError, stream) => {
            if (streamError || !stream) return fail(new ArchiveError('无法读取技能包中的文件。'))
            const chunks = []
            let size = 0
            stream.on('data', (chunk) => {
              size += chunk.length
              if (size > maxFileBytes) {
                stream.destroy(new ArchiveError('技能包中的单个文件过大。'))
                return
              }
              chunks.push(chunk)
            })
            stream.on('error', (err) => fail(err))
            stream.on('end', () => {
              if (settled) return
              files.set(name, Buffer.concat(chunks, size))
              zip.readEntry()
            })
          })
        } catch (err) {
          fail(err)
        }
      })
      zip.readEntry()
    })
  })
}

export function stripSingleRoot(files) {
  const names = [...files.keys()]
  if (names.includes('SKILL.md')) return files
  const roots = new Set(names.map((name) => name.split('/')[0]))
  if (roots.size !== 1) return files
  const root = [...roots][0]
  if (!names.every((name) => name.startsWith(`${root}/`))) return files
  const result = new Map()
  for (const [name, data] of files) result.set(name.slice(root.length + 1), data)
  return result
}
