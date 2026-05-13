function sanitizeFilename(name: string): string {
  return name.replace(/[\\/:*?"<>|]/g, '_').slice(0, 80) || 'image'
}

// #ifdef H5
function downloadH5(base64: string, filename: string): void {
  const a = document.createElement('a')
  a.href = `data:image/jpeg;base64,${base64}`
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}
// #endif

// #ifndef H5
async function downloadMP(base64: string, filename: string): Promise<void> {
  const fs = uni.getFileSystemManager()
  const filePath = `${(uni as unknown as { env: { USER_DATA_PATH: string } }).env.USER_DATA_PATH}/${filename}`
  await new Promise<void>((resolve, reject) => {
    fs.writeFile({
      filePath,
      data: base64,
      encoding: 'base64',
      success: () => resolve(),
      fail: reject,
    })
  })
  await new Promise<void>((resolve, reject) => {
    uni.saveImageToPhotosAlbum({
      filePath,
      success: () => resolve(),
      fail: (err: { errMsg?: string }) => {
        const msg = err?.errMsg ?? ''
        if (msg.includes('auth deny') || msg.includes('authorize')) {
          uni.showModal({
            title: '需要相册权限',
            content: '请在设置中允许保存到相册',
            confirmText: '去设置',
            success: (m) => {
              if (m.confirm) uni.openSetting({})
            },
          })
        }
        reject(err)
      },
    })
  })
}
// #endif

export async function downloadImage(base64: string, baseName: string): Promise<void> {
  const filename = `${sanitizeFilename(baseName)}.jpg`
  uni.showLoading({ title: '保存中', mask: true })
  try {
    // #ifdef H5
    downloadH5(base64, filename)
    // #endif
    // #ifndef H5
    await downloadMP(base64, filename)
    // #endif
    uni.hideLoading()
    uni.showToast({ title: '已保存', icon: 'success' })
  } catch (err) {
    uni.hideLoading()
    const msg = (err as { errMsg?: string })?.errMsg ?? ''
    if (!msg.includes('auth deny') && !msg.includes('authorize')) {
      uni.showToast({ title: '保存失败', icon: 'none' })
    }
    console.error('[downloadImage] failed', err)
  }
}
