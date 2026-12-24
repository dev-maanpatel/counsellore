import {
  Children,
  cloneElement,
  isValidElement,
  type ComponentPropsWithoutRef,
  type ReactElement,
  type ReactNode,
} from 'react';

/** Wrap every word so it can rise into place. Nested elements such as <em> are kept. */
function splitWords(node: ReactNode, counter: { n: number }): ReactNode {
  return Children.map(node, (child) => {
    if (typeof child === 'string' || typeof child === 'number') {
      return String(child)
        .split(/(\s+)/)
        .map((part, i) =>
          !part || /^\s+$/.test(part) ? (
            part
          ) : (
            <span className="w" key={i}>
              <span style={{ transitionDelay: `${Math.min(counter.n++ * 32, 480)}ms` }}>{part}</span>
            </span>
          ),
        );
    }
    if (isValidElement(child)) {
      const el = child as ReactElement<{ children?: ReactNode }>;
      return el.props.children ? cloneElement(el, undefined, splitWords(el.props.children, counter)) : el;
    }
    return child;
  });
}

type Tag = 'h1' | 'h2';
type Props<T extends Tag> = { as?: T; children: ReactNode } & ComponentPropsWithoutRef<T>;

/** Heading whose words rise in one after another when it scrolls into view. */
export function SplitText<T extends Tag = 'h2'>({ as, children, className = '', ...rest }: Props<T>) {
  const Heading: Tag = as ?? 'h2';
  return (
    <Heading className={`${className} tsplit`.trim()} {...rest}>
      {splitWords(children, { n: 0 })}
    </Heading>
  );
}
