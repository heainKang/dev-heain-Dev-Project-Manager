import React, { useState, useRef, useCallback, useEffect } from 'react';
import { FiUpload, FiX } from 'react-icons/fi';

interface ImageData {
  id: string;
  name: string;
  base64: string;
  size: number;
}

interface ImageUploadProps {
  images: ImageData[];
  onImagesChange: (images: ImageData[]) => void;
  maxImages?: number;
  maxSizePerImage?: number; // MB
}

const ImageUpload: React.FC<ImageUploadProps> = ({
  images,
  onImagesChange,
  maxImages = 10,
  maxSizePerImage = 5
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);

  // 파일을 base64로 변환하는 함수
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  };

  // 파일 처리 함수
  const processFiles = useCallback(async (fileList: FileList | File[]) => {
    // 이미지 파일 유효성 검사 (로컬 함수로 이동)
    const validateFile = (file: File): string | null => {
      if (!file.type.startsWith('image/')) {
        return '이미지 파일만 업로드 가능합니다.';
      }
      
      if (file.size > maxSizePerImage * 1024 * 1024) {
        return `파일 크기는 ${maxSizePerImage}MB를 초과할 수 없습니다.`;
      }
      
      if (images.length >= maxImages) {
        return `최대 ${maxImages}개의 이미지만 업로드 가능합니다.`;
      }
      
      return null;
    };

    setError(null);
    const files = Array.from(fileList);
    const newImages: ImageData[] = [];

    for (const file of files) {
      const validationError = validateFile(file);
      if (validationError) {
        setError(validationError);
        return;
      }

      try {
        const base64 = await fileToBase64(file);
        const imageData: ImageData = {
          id: Date.now() + Math.random().toString(36),
          name: file.name,
          base64,
          size: file.size
        };
        newImages.push(imageData);
      } catch (error) {
        setError('이미지 처리 중 오류가 발생했습니다.');
        return;
      }
    }

    if (newImages.length > 0) {
      const updatedImages = [...images, ...newImages].slice(0, maxImages);
      onImagesChange(updatedImages);
    }
  }, [images, onImagesChange, maxImages, maxSizePerImage]);

  // 드래그앤드롭 이벤트 핸들러
  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      processFiles(files);
    }
  }, [processFiles]);

  // 파일 선택 핸들러
  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processFiles(files);
    }
    // input 값 초기화 (같은 파일 재선택 가능하도록)
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [processFiles]);

  // 클립보드 붙여넣기 핸들러
  const handlePaste = useCallback((e: ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    const files: File[] = [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        const file = items[i].getAsFile();
        if (file) {
          files.push(file);
        }
      }
    }

    if (files.length > 0) {
      e.preventDefault();
      processFiles(files);
    }
  }, [processFiles]);

  // 클립보드 이벤트 리스너 등록
  useEffect(() => {
    document.addEventListener('paste', handlePaste);
    return () => {
      document.removeEventListener('paste', handlePaste);
    };
  }, [handlePaste]);

  // 이미지 삭제 함수
  const removeImage = useCallback((imageId: string) => {
    const updatedImages = images.filter(img => img.id !== imageId);
    onImagesChange(updatedImages);
    setError(null);
  }, [images, onImagesChange]);

  // 파일 크기를 읽기 쉬운 형태로 변환
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-4">
      {/* 드롭존 */}
      <div
        ref={dropZoneRef}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`
          relative border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors
          ${isDragOver 
            ? 'border-primary-500 bg-primary-50' 
            : 'border-gray-300 hover:border-gray-400'
          }
        `}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*"
          onChange={handleFileSelect}
          className="hidden"
        />
        
        <div className="space-y-2">
          <FiUpload className="mx-auto text-3xl text-gray-400" />
          <div className="text-sm text-gray-600">
            <p className="font-medium">클릭하여 이미지를 선택하거나</p>
            <p>이미지를 여기로 드래그 앤 드롭하세요</p>
            <p className="text-xs text-gray-500 mt-1">
              Ctrl+V로 클립보드의 이미지를 붙여넣을 수도 있습니다
            </p>
          </div>
          <p className="text-xs text-gray-500">
            최대 {maxImages}개, 파일당 최대 {maxSizePerImage}MB
          </p>
        </div>
      </div>

      {/* 에러 메시지 */}
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* 이미지 썸네일 미리보기 */}
      {images.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-medium text-gray-900">
            업로드된 이미지 ({images.length}/{maxImages})
          </h4>
          
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {images.map((image) => (
              <div key={image.id} className="relative group">
                <div className="aspect-square rounded-lg overflow-hidden bg-gray-100 border border-gray-200">
                  <img
                    src={image.base64}
                    alt={image.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                
                {/* 삭제 버튼 */}
                <button
                  onClick={() => removeImage(image.id)}
                  className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors group-hover:opacity-100 opacity-0"
                >
                  <FiX className="w-4 h-4" />
                </button>
                
                {/* 파일 정보 */}
                <div className="mt-1 text-xs text-gray-600 truncate">
                  <p className="truncate" title={image.name}>{image.name}</p>
                  <p>{formatFileSize(image.size)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 사용법 안내 */}
      {images.length === 0 && (
        <div className="text-xs text-gray-500 space-y-1">
          <p>💡 <strong>사용법:</strong></p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>위 영역을 클릭해서 파일 선택</li>
            <li>이미지를 드래그해서 위 영역에 드롭</li>
            <li>이미지를 복사한 후 Ctrl+V로 붙여넣기</li>
            <li>스크린샷을 찍은 후 바로 Ctrl+V로 붙여넣기</li>
          </ul>
        </div>
      )}
    </div>
  );
};

export default ImageUpload;