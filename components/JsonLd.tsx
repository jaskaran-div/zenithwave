/**
 * schema.org structured data as a JSON-LD <script>. Pass one or more nodes;
 * they are emitted as a single @graph. "<" is escaped so content can never
 * close the script tag (see the Next.js JSON-LD guide).
 */
export default function JsonLd({ data }: { data: object | object[] }) {
  const graph = { "@context": "https://schema.org", "@graph": Array.isArray(data) ? data : [data] };
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }} />
  );
}
