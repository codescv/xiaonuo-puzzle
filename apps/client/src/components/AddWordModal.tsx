import React, { useEffect, useRef, useState } from 'react';
import { CUSTOM_STICKER_ICONS, customIconDataUrl } from '../data/customIcons';
import type { WorldId } from '../data/types';
import { soundEngine } from '../engine/audio';
import { triggerLightHaptic, triggerSuccessHaptic } from '../engine/native';
import { useGameStore } from '../store/gameStore';
import { IconClose, IconPhoto, IconPlus, IconSpeaker, IconTrash } from './Icons';

/** Center-crops and compresses an uploaded photo onto a 256x256 JPEG data URL for fast offline storage. */
async function compressUploadedImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, size, size);
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const AddWordModal: React.FC = () => {
  const open = useGameStore((s) => s.addWordModalOpen);
  const setOpen = useGameStore((s) => s.setAddWordModalOpen);
  const customWords = useGameStore((s) => s.customWords);
  const addCustomWord = useGameStore((s) => s.addCustomWord);
  const removeCustomWord = useGameStore((s) => s.removeCustomWord);

  const [tab, setTab] = useState<'add' | 'list'>('add');
  const [rawWord, setRawWord] = useState('');
  const [rawPhrase, setRawPhrase] = useState('');
  const [wordManuallyEdited, setWordManuallyEdited] = useState(false);
  const [phraseManuallyEdited, setPhraseManuallyEdited] = useState(false);
  const [worldId, setWorldId] = useState<WorldId>('bluey');
  const [iconId, setIconId] = useState<string>('panda');
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [notice, setNotice] = useState<{ text: string; isError?: boolean } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) {
      setNotice(null);
      setWordManuallyEdited(false);
      setPhraseManuallyEdited(false);
    }
  }, [open]);

  if (!open) return null;

  const cleanWord = rawWord.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 10);
  const displayWord = cleanWord ? cleanWord[0] + cleanWord.slice(1).toLowerCase() : '';
  const effectivePhrase = rawPhrase.trim() || (displayWord ? `Look! It is a ${displayWord.toLowerCase()}!` : '');
  const previewImg = imageDataUrl || customIconDataUrl(iconId);
  const canSave = cleanWord.length >= 2;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressUploadedImage(file);
      setImageDataUrl(compressed);
      setNotice({ text: '已选择相册图片' });
    } catch {
      setNotice({ text: '图片读取失败，请换一张试试', isError: true });
    }
  };

  const handleSave = () => {
    if (!canSave) return;
    const result = addCustomWord({
      word: cleanWord,
      display: displayWord,
      phrase: effectivePhrase,
      worldId,
      iconId,
      imageDataUrl,
    });
    if (!result.ok) {
      setNotice({ text: result.error, isError: true });
      return;
    }
    soundEngine.unlock();
    soundEngine.playFanfare();
    void triggerSuccessHaptic();
    setRawWord('');
    setRawPhrase('');
    setWordManuallyEdited(false);
    setPhraseManuallyEdited(false);
    setImageDataUrl(undefined);
    setNotice({ text: `已添加单词 ${result.word.word}！已同步到贴纸本、听音找词和小火车` });
    setTab('list');
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Add Custom Word"
      data-testid="add-word-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="modal-card add-word-card">
        <div className="modal-header">
          <h2 className="modal-title">自定义单词本</h2>
          <button
            type="button"
            className="chip-btn"
            data-testid="close-add-word-modal"
            onClick={() => setOpen(false)}
          >
            <IconClose size={16} />
          </button>
        </div>

        {/* Duolingo-style flat pill switcher */}
        <div className="add-word-tabs">
          <button
            type="button"
            data-testid="add-word-tab-new"
            className={`add-word-tab ${tab === 'add' ? 'active' : ''}`}
            onClick={() => setTab('add')}
          >
            <IconPlus size={16} />
            <span>添加新单词</span>
          </button>
          <button
            type="button"
            data-testid="add-word-tab-list"
            className={`add-word-tab ${tab === 'list' ? 'active' : ''}`}
            onClick={() => setTab('list')}
          >
            <span>已添加 ({customWords.length})</span>
          </button>
        </div>

        {notice && (
          <div className={`add-word-notice ${notice.isError ? 'error' : ''}`}>
            {notice.text}
          </div>
        )}

        {tab === 'add' ? (
          <div className="add-word-form">
            <div className="add-word-top-row">
              <div className="add-word-preview-box">
                <img src={previewImg} alt={displayWord || 'Preview'} draggable={false} />
              </div>
              <div className="add-word-inputs">
                <label className="add-word-label">
                  <span>英文单词 (2-10 字母)</span>
                  <input
                    type="text"
                    className="add-word-input"
                    data-testid="custom-word-input"
                    placeholder="例如: PANDA, MAMA, MILK"
                    maxLength={12}
                    value={rawWord}
                    onChange={(e) => {
                      setRawWord(e.target.value);
                      setWordManuallyEdited(e.target.value.trim().length > 0);
                    }}
                  />
                </label>
                <label className="add-word-label">
                  <span>英文例句 (选填)</span>
                  <input
                    type="text"
                    className="add-word-input"
                    data-testid="custom-phrase-input"
                    placeholder="例如: A cute little panda!"
                    maxLength={60}
                    value={rawPhrase}
                    onChange={(e) => {
                      setRawPhrase(e.target.value);
                      setPhraseManuallyEdited(e.target.value.trim().length > 0);
                    }}
                  />
                </label>
              </div>
            </div>

            {cleanWord.length > 0 && (
              <div className="add-word-tiles-preview" aria-label="Letter preview">
                {cleanWord.split('').map((ch, idx) => (
                  <span key={`${ch}-${idx}`} className="mini-letter-tile">
                    {ch}
                  </span>
                ))}
              </div>
            )}

            <div className="add-word-controls-row">
              <div className="setting-chips">
                <button
                  type="button"
                  className={`chip-btn ${worldId === 'bluey' ? 'selected' : ''}`}
                  onClick={() => setWorldId('bluey')}
                >
                  快乐后院
                </button>
                <button
                  type="button"
                  className={`chip-btn ${worldId === 'ice' ? 'selected' : ''}`}
                  onClick={() => setWorldId('ice')}
                >
                  冰雪王国
                </button>
              </div>

              <button
                type="button"
                className="chip-btn"
                disabled={!canSave}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playAnyWord(
                    {
                      id: cleanWord.toLowerCase(),
                      word: cleanWord,
                      display: displayWord,
                      phrase: effectivePhrase,
                    },
                    true,
                  );
                }}
              >
                <IconSpeaker size={15} />
                <span>试听发音</span>
              </button>
            </div>

            <div className="add-word-section-head">
              <span>选择 2D 卡通贴纸（点选可自动填词）</span>
              <button
                type="button"
                className="chip-btn"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                onClick={() => fileInputRef.current?.click()}
              >
                <IconPhoto size={15} />
                <span>相册选图</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => void handlePhotoUpload(e)}
              />
            </div>

            <div className="icon-picker-grid">
              {CUSTOM_STICKER_ICONS.map((icon) => {
                const selected = !imageDataUrl && iconId === icon.id;
                return (
                  <button
                    key={icon.id}
                    type="button"
                    data-testid={`custom-icon-${icon.id}`}
                    className={`icon-picker-cell ${selected ? 'selected' : ''}`}
                    onClick={() => {
                      void triggerLightHaptic();
                      setImageDataUrl(undefined);
                      setIconId(icon.id);
                      const trimmedWord = rawWord.trim().toUpperCase();
                      const trimmedPhrase = rawPhrase.trim();
                      const isPresetWord =
                        !trimmedWord ||
                        CUSTOM_STICKER_ICONS.some((i) => i.suggestedWord === trimmedWord);
                      const isPresetPhrase =
                        !trimmedPhrase ||
                        CUSTOM_STICKER_ICONS.some((i) => i.suggestedPhrase === trimmedPhrase);
                      if (!wordManuallyEdited || isPresetWord) {
                        setRawWord(icon.suggestedWord);
                        setWordManuallyEdited(false);
                      }
                      if (!phraseManuallyEdited || isPresetPhrase) {
                        setRawPhrase(icon.suggestedPhrase);
                        setPhraseManuallyEdited(false);
                      }
                    }}
                  >
                    <img src={customIconDataUrl(icon.id)} alt={icon.label} draggable={false} />
                    <span>{icon.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              data-testid="save-custom-word-btn"
              className="duo-cta-btn green"
              disabled={!canSave}
              onClick={handleSave}
            >
              保存到单词本
            </button>
          </div>
        ) : (
          <div className="custom-word-list" data-testid="custom-word-list">
            {customWords.length === 0 ? (
              <div className="custom-word-empty">
                还没有自定义单词，点上方「添加新单词」给小诺加几个最爱的英文词吧！
              </div>
            ) : (
              customWords.map((cw) => (
                <div key={cw.id} className="custom-word-item" data-testid={`custom-word-row-${cw.word}`}>
                  <img
                    src={cw.imageDataUrl || customIconDataUrl(cw.iconId)}
                    alt={cw.display}
                    className="custom-word-thumb"
                    draggable={false}
                  />
                  <div className="custom-word-meta">
                    <div className="custom-word-title">
                      {cw.word}
                      <span className={`custom-world-tag ${cw.worldId}`}>
                        {cw.worldId === 'ice' ? '冰雪王国' : '快乐后院'}
                      </span>
                    </div>
                    <div className="custom-word-phrase">{cw.phrase}</div>
                  </div>
                  <button
                    type="button"
                    className="chip-btn"
                    aria-label={`Listen to ${cw.display}`}
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playAnyWord(cw, true);
                    }}
                  >
                    <IconSpeaker size={16} />
                  </button>
                  <button
                    type="button"
                    className="chip-btn danger-chip"
                    aria-label={`Delete ${cw.display}`}
                    data-testid={`delete-custom-word-${cw.word}`}
                    onClick={() => removeCustomWord(cw.id)}
                  >
                    <IconTrash size={16} />
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
