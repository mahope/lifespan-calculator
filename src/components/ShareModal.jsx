import React, { useState, useRef, useEffect, useId } from 'react';
import ShareCard from './ShareCard';
import { LIFESTYLE_KEYS } from '../hooks/useLifespanCalculator';
import { buildShareParams } from '../utils/shareState';
import { formatSignedYears, formatYears } from '../utils/lifespanMath';
import { track } from '../utils/analytics';
import { PROJECTION_LABELS } from '../utils/projectionLabels';

const ShareModal = ({ isOpen, onClose, resultData, lifestyleFactors, isAdvanced = false }) => {
  const [copySuccess, setCopySuccess] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [downloadError, setDownloadError] = useState(false);
  // Lifestyle answers are health-related: never in the link unless ticked.
  const [includeLifestyle, setIncludeLifestyle] = useState(false);
  const shareCardRef = useRef(null);
  const dialogRef = useRef(null);
  const pressedBackdrop = useRef(false);
  const titleId = useId();
  const visible = Boolean(isOpen && resultData);

  // showModal() moves focus in, makes the page behind inert and closes on Escape.
  useEffect(() => {
    if (visible) dialogRef.current.showModal();
  }, [visible]);

  // Opt-in applies per opening: never carry a ticked box over to the next result.
  useEffect(() => {
    setIncludeLifestyle(false);
    setDownloadError(false);
  }, [isOpen]);

  if (!visible) return null;

  // Always close through the dialog, which gives focus back to the opener; its close event then runs onClose.
  const close = () => dialogRef.current.close();

  // Without this, Tab after the last control goes to the browser's own toolbar before it comes back.
  const wrapTab = (e) => {
    if (e.key !== 'Tab') return;
    const controls = e.currentTarget.querySelectorAll('button, input');
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (document.activeElement !== (e.shiftKey ? first : last)) return;
    e.preventDefault();
    (e.shiftKey ? last : first).focus();
  };

  // Minimal link: gender + whole-year age (never the birthdate). Lifestyle values
  // are appended only when the user opts in.
  const query = new URLSearchParams(
    buildShareParams({
      gender: resultData.gender,
      age: parseFloat(resultData.age),
      includeLifestyle: isAdvanced && includeLifestyle,
      lifestyle: lifestyleFactors,
      keys: LIFESTYLE_KEYS,
    })
  ).toString();
  const shareUrl = `${window.location.origin}${window.location.pathname}?${query}`;
  const basis = PROJECTION_LABELS[resultData.projection] || PROJECTION_LABELS.period;
  // No nested parentheses: the DST label already carries its own.
  const basisInline = resultData.projection === 'projected' ? 'fremskrevet af Danmarks Statistik' : 'nuværende dødelighed';
  // The link carries no projection state (page state only), so it opens the period view.
  const linkNote = resultData.projection === 'projected' ? ' Linket viser nuværende dødelighed.' : '';
  const shareText = `Jeg har statistisk ${formatYears(Number(resultData.remainingYears))} år tilbage at leve (${basisInline})!${linkNote} 🕐 Beregn din egen levetid på`;

  // Copy link to clipboard
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopySuccess('link');

      // Track the share (src/utils/analytics.js)
      track('Share', { method: 'clipboard-link' });

      setTimeout(() => setCopySuccess(''), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  // Copy formatted results to clipboard
  const copyResults = async () => {
    const text = `🕐 Mine Levetidsresultater

📊 Forventet levetid: ${resultData.adjustedLifeExpectancy} år
⏳ Resterende tid: ${formatYears(Number(resultData.remainingYears))} år (${resultData.remainingDays} dage)
📅 Estimeret slutdato: ${resultData.endDate}
📍 Baseret på: ${resultData.dataSource}
🔎 Grundlag: ${basis}${linkNote}

${resultData.lifestyleImpact !== 0 ? `💪 Livsstil påvirkning: ${formatSignedYears(resultData.lifestyleImpact)}` : ''}

Beregn din egen: ${shareUrl}`;

    try {
      await navigator.clipboard.writeText(text);
      setCopySuccess('results');

      track('Share', { method: 'clipboard-results' });

      setTimeout(() => setCopySuccess(''), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  // Native share (mobile)
  const nativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Mine levetidsresultater',
          text: shareText,
          url: shareUrl
        });

        track('Share', { method: 'native' });
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error('Error sharing:', err);
        }
      }
    }
  };

  // Social media shares
  const shareToTwitter = () => {
    const text = encodeURIComponent(`${shareText} #levetid #sundhed`);
    const url = encodeURIComponent(shareUrl);
    window.open(`https://twitter.com/intent/tweet?text=${text}&url=${url}`, '_blank', 'width=550,height=420');

    track('Share', { method: 'twitter' });
  };

  const shareToFacebook = () => {
    const url = encodeURIComponent(shareUrl);
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${url}`, '_blank', 'width=550,height=420');

    track('Share', { method: 'facebook' });
  };

  const shareToLinkedIn = () => {
    const url = encodeURIComponent(shareUrl);
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${url}`, '_blank', 'width=550,height=420');

    track('Share', { method: 'linkedin' });
  };

  const shareToWhatsApp = () => {
    const text = encodeURIComponent(`${shareText} ${shareUrl}`);
    window.open(`https://wa.me/?text=${text}`, '_blank');

    track('Share', { method: 'whatsapp' });
  };

  // Download the actual preview card as a PNG (so download == preview).
  const downloadImage = async () => {
    if (isGenerating || !shareCardRef.current) return;
    setIsGenerating(true);
    setDownloadError(false);

    try {
      const { toPng } = await import('html-to-image');
      const dataUrl = await toPng(shareCardRef.current, {
        pixelRatio: 2,
        cacheBust: true,
      });
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = 'levetidsresultater.png';
      a.click();

      track('Share', { method: 'download-image' });
    } catch (err) {
      console.error('Failed to generate image:', err);
      setDownloadError(true);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-md border bg-card text-foreground shadow-xl backdrop:bg-black/50"
      onClose={onClose}
      onKeyDown={wrapTab}
      // A click on the backdrop has the dialog itself as its target. So has a drag from inside to outside
      // (selecting text), so the press must have started on the backdrop too.
      onPointerDown={(e) => (pressedBackdrop.current = e.target === e.currentTarget)}
      onClick={(e) => e.target === e.currentTarget && pressedBackdrop.current && close()}
    >
      {/* Header */}
      <div className="border-b px-6 py-4 flex items-center justify-between sticky top-0 bg-card z-10">
        <h2 id={titleId} className="fig text-xl font-semibold">Del dine resultater</h2>
        <button
          onClick={close}
          className="-mr-2 inline-grid min-h-11 min-w-11 place-items-center text-muted-foreground hover:text-foreground"
          aria-label="Luk"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Content */}
      <div className="p-6 space-y-6">
        {/* Preview Card */}
        <div ref={shareCardRef}>
          <ShareCard resultData={resultData} />
        </div>

        {/* Link privacy: the link only holds gender and age unless ticked */}
        {isAdvanced && (
          <label className="flex items-start gap-3 text-sm cursor-pointer">
            <input
              type="checkbox"
              className="mt-1 h-4 w-4"
              checked={includeLifestyle}
              onChange={(e) => setIncludeLifestyle(e.target.checked)}
            />
            <span>
              Del også mine livsstilsvalg
              <span className="block text-xs text-muted-foreground">
                Linket indeholder som standard kun køn og alder. Livsstilsvalgene (fx rygning og alkohol) er
                helbredsoplysninger og tages kun med, hvis du krydser af.
              </span>
            </span>
          </label>
        )}

        {/* Quick Actions */}
        <div className="space-y-3">
          <h3 className="font-sans text-sm font-medium text-muted-foreground">Hurtige handlinger</h3>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={copyLink}
              className="btn btn-outline flex items-center justify-center gap-2 relative"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
              </svg>
              {copySuccess === 'link' ? 'Kopieret!' : 'Kopiér link'}
            </button>

            <button
              onClick={copyResults}
              className="btn btn-outline flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              {copySuccess === 'results' ? 'Kopieret!' : 'Kopiér tekst'}
            </button>
          </div>

          {navigator.share && (
            <button
              onClick={nativeShare}
              className="btn btn-primary w-full flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
              </svg>
              Del via mobil
            </button>
          )}
        </div>

        {/* Social Media */}
        <div className="space-y-3">
          <h3 className="font-sans text-sm font-medium text-muted-foreground">Del på sociale medier</h3>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={shareToTwitter}
              className="btn btn-outline flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
              </svg>
              Twitter/X
            </button>

            <button
              onClick={shareToFacebook}
              className="btn btn-outline flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
              </svg>
              Facebook
            </button>

            <button
              onClick={shareToLinkedIn}
              className="btn btn-outline flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
              </svg>
              LinkedIn
            </button>

            <button
              onClick={shareToWhatsApp}
              className="btn btn-outline flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
              </svg>
              WhatsApp
            </button>
          </div>
        </div>

        {/* Download Image */}
        <div className="space-y-3">
          <h3 className="font-sans text-sm font-medium text-muted-foreground">Gem som billede</h3>
          <button
            onClick={downloadImage}
            // Not `disabled`: that would drop the keyboard focus out of the dialog.
            aria-disabled={isGenerating}
            className="btn btn-secondary w-full flex items-center justify-center gap-2"
          >
            {isGenerating ? (
              <>
                <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Genererer...
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Download billede
              </>
            )}
          </button>
          {downloadError && (
            <p role="alert" className="text-sm text-destructive">
              Billedet kunne ikke oprettes. Genindlæs siden og prøv igen.
            </p>
          )}
        </div>
      </div>
    </dialog>
  );
};

export default ShareModal;
