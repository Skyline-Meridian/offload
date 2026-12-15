import { parseInline } from '@/lib/inline-markup'

/** A line of site text with bold and links (`**bold**`, `[text](https://…)`). */
export function InlineText({ text }: { text: string }): React.JSX.Element {
  return (
    <>
      {parseInline(text).map((part, index) =>
        part.kind === 'bold' ? (
          <strong key={index}>{part.text}</strong>
        ) : part.kind === 'link' ? (
          <a key={index} href={part.href} className="text-link" rel="noreferrer">
            {part.text}
          </a>
        ) : (
          <span key={index}>{part.text}</span>
        ),
      )}
    </>
  )
}
