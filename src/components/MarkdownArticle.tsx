import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";

export interface MarkdownArticleProps {
  markdown: string;
}

const markdownComponents: Components = {
  h1: ({ children }) => (
    <h1 className="mb-4 mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="mb-3 mt-7 border-b border-slate-800 pb-2 text-xl font-semibold text-white">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="mb-2 mt-5 text-lg font-semibold text-slate-100">{children}</h3>
  ),
  p: ({ children }) => (
    <p className="my-3 text-sm leading-7 text-slate-300 sm:text-base">{children}</p>
  ),
  ul: ({ children }) => (
    <ul className="my-3 list-disc space-y-1.5 pl-6 text-sm leading-7 text-slate-300 sm:text-base">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="my-3 list-decimal space-y-1.5 pl-6 text-sm leading-7 text-slate-300 sm:text-base">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="pl-1">{children}</li>,
  strong: ({ children }) => <strong className="font-semibold text-white">{children}</strong>,
  blockquote: ({ children }) => (
    <blockquote className="my-4 rounded-r-xl border-l-4 border-sky-500/70 bg-slate-950/70 px-4 py-3 text-sm text-slate-200">
      {children}
    </blockquote>
  ),
  a: ({ href, children }) => (
    <a
      href={href}
      target={href?.startsWith("http") ? "_blank" : undefined}
      rel={href?.startsWith("http") ? "noopener noreferrer" : undefined}
      className="font-medium text-sky-400 underline decoration-sky-500/50 underline-offset-2 transition hover:text-sky-300"
    >
      {children}
    </a>
  ),
  hr: () => <hr className="my-6 border-slate-800" />,
  pre: ({ children }) => (
    <pre className="my-4 overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 p-4 text-xs leading-6 text-slate-100 sm:text-sm">
      {children}
    </pre>
  ),
  code: ({ className, children, ...rest }) => {
    const isBlock = Boolean(className);
    if (isBlock) {
      return (
        <code className={`${className ?? ""} font-mono`} {...rest}>
          {children}
        </code>
      );
    }
    return (
      <code
        className="rounded border border-slate-700/80 bg-slate-800/80 px-1.5 py-0.5 font-mono text-[0.85em] text-sky-200"
        {...rest}
      >
        {children}
      </code>
    );
  },
  table: ({ children }) => (
    <div className="my-4 overflow-x-auto rounded-xl border border-slate-800">
      <table className="w-full border-collapse text-left text-sm">{children}</table>
    </div>
  ),
  thead: ({ children }) => (
    <thead className="border-b border-slate-800 bg-slate-950/80 text-xs font-semibold uppercase tracking-wider text-slate-300">
      {children}
    </thead>
  ),
  tbody: ({ children }) => <tbody className="divide-y divide-slate-800/80">{children}</tbody>,
  tr: ({ children }) => <tr className="hover:bg-slate-800/30">{children}</tr>,
  th: ({ children }) => <th className="px-4 py-2.5 font-semibold text-slate-200">{children}</th>,
  td: ({ children }) => <td className="px-4 py-2.5 text-slate-300">{children}</td>,
};

export function MarkdownArticle({ markdown }: MarkdownArticleProps) {
  return (
    <article className="rounded-2xl border border-slate-800 bg-slate-900/75 px-6 py-6 sm:px-8">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={markdownComponents}
      >
        {markdown}
      </ReactMarkdown>
    </article>
  );
}
