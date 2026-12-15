import { InlineText } from '@/components/content/inline-text'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'
import type { LegalDocument } from '@/content/legal'

/** A legal page: title, effective date and the text blocks. */
export function LegalPage({ document }: { document: LegalDocument }): React.JSX.Element {
  return (
    <main>
      <PageHeader title={document.title} eyebrow={`Effective date: ${document.effective}`} />
      <Container size="narrow" className="flex flex-col gap-sm py-xl">
        {document.blocks.map((block, index) => {
          if (block.type === 'heading') {
            return (
              <h2 key={index} className="text-h4 pt-sm">
                {block.text}
              </h2>
            )
          }
          if (block.type === 'text') {
            return (
              <p key={index} className="text-body">
                <InlineText text={block.text} />
              </p>
            )
          }
          const List = block.type === 'numbers' ? 'ol' : 'ul'
          return (
            <List
              key={index}
              className={block.type === 'numbers' ? 'text-body list-decimal pl-lg' : 'text-body list-disc pl-lg'}
            >
              {block.items.map((item) => (
                <li key={item}>
                  <InlineText text={item} />
                </li>
              ))}
            </List>
          )
        })}
      </Container>
    </main>
  )
}
