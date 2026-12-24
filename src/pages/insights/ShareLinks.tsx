import { Icon } from '@/components/ui/Icon';
import { useLocation } from 'react-router';
import { copyText } from '@/lib/files';
import { useToast } from '@/providers/toast';
import { SITE_URL } from '@/config/pages';

export function ShareLinks({ title }: { title: string }) {
  const toast = useToast();
  const { pathname, search } = useLocation();
  const origin = typeof window === 'undefined' ? SITE_URL : window.location.origin;
  const url = origin + pathname + search.replace(/[?&]preview=1/, '');
  const copy = async () => {
    const ok = await copyText(url);
    toast(ok ? 'Link copied' : 'Could not copy the link', ok ? 'info' : 'error');
  };
  return (
    <div className="share" aria-label="Share this guide">
      <a
        href={`https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on WhatsApp"
      >
        <Icon name="whatsapp" />
      </a>
      <a
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on LinkedIn"
      >
        <Icon name="linkedin" />
      </a>
      <button type="button" aria-label="Copy link" onClick={copy}>
        <Icon name="link" strokeWidth={2} />
      </button>
    </div>
  );
}
