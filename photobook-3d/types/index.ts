export interface Album {
  id: string
  session_id: string
  created_at: string
  updated_at: string
}

export interface BookImage {
  id: string
  album_id: string
  storage_path: string
  original_filename: string
  width?: number
  height?: number
  page_order: number
  created_at: string
}

export interface UploadImageData {
  base64Data: string
  filename: string
}

export interface UploadResult {
  id: string
  url: string
  storagePath: string
  pageOrder: number
  filename: string
}
