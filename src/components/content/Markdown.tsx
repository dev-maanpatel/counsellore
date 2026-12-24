import { Fragment, useMemo, type ReactNode } from 'react';
import { Link } from 'react-router';
import { parseInline, parseMarkdown, type Block, type Inline } from '@/lib/markdown';

const UNDERLINE = { textDecoration: 'underline' };

function renderInline(nodes: Inline[], underline: boolean): ReactNode {
  return nodes.map((node, i) => {
    if (node.type === 'text') return <Fragment key={i}>{node.text}</Fragment>;
    const children = renderInline(node.children, underline);
    if (node.type === 'strong') return <strong key={i}>{children}</strong>;
    if (node.type === 'em') return <em key={i}>{children}</em>;
    if (node.type === 'placeholder') {
      return (
        <span key={i} className="ph">
          {children}
        </span>
      );
    }
    if (node.type !== 'link') return <Fragment key={i}>{children}</Fragment>;
    const style = underline ? UNDERLINE : undefined;
    if (node.href.startsWith('/')) {
      return (
        <Link key={i} to={node.href} style={style}>
          {children}
        </Link>
      );
    }
    const external = /^https?:/i.test(node.href) && { target: '_blank', rel: 'noopener noreferrer' };
    return (
      <a key={i} href={node.href} style={style} {...external}>
        {children}
      </a>
    );
  });
}

/** One line of formatted text, without a wrapper. */
export const InlineMarkdown = ({ text, underline = false }: { text: string; underline?: boolean }) =>
  renderInline(parseInline(text), underline);

function BlockView({ block, lede }: { block: Block; lede?: boolean }) {
  switch (block.type) {
    case 'heading': {
      const Heading = block.level === 2 ? 'h2' : 'h3';
      return (
        <Heading id={block.id}>
          <InlineMarkdown text={block.text} />
        </Heading>
      );
    }
    case 'list': {
      const List = block.ordered ? 'ol' : 'ul';
      return (
        <List>
          {block.items.map((item, i) => (
            <li key={i}>
              <InlineMarkdown text={item} />
            </li>
          ))}
        </List>
      );
    }
    case 'table':
      return (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {block.head.map((cell, i) => (
                  <th key={i} scope="col">
                    <InlineMarkdown text={cell} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => (
                    <td key={j}>
                      <InlineMarkdown text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'answer':
      return (
        <div className="answer">
          <b>The short answer</b>
          <p>
            <InlineMarkdown text={block.text} />
          </p>
        </div>
      );
    case 'note':
      return (
        <div className="callout">
          <InlineMarkdown text={block.text} />
        </div>
      );
    case 'smallPrint':
      return (
        <p className="disclaimer">
          <InlineMarkdown text={block.text} />
        </p>
      );
    case 'paragraph':
      return (
        <p className={lede ? 'lede' : undefined}>
          <InlineMarkdown text={block.text} />
        </p>
      );
  }
}

interface Props {
  source: string;
  /** Style the first paragraph as an introduction. */
  lede?: boolean;
}

export function Markdown({ source, lede }: Props) {
  const blocks = useMemo(() => parseMarkdown(source), [source]);
  const intro = lede ? blocks.findIndex((b) => b.type === 'paragraph') : -1;
  return blocks.map((block, i) => <BlockView key={i} block={block} lede={i === intro} />);
}
