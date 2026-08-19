function DecorativeFrame({ crowned = false }: { crowned?: boolean }) {
  return (
    <svg className={`decorative-frame ${crowned ? 'decorative-frame--crowned' : ''}`} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path className="frame-line frame-line--outer" d="M3 0.7H97L99.3 3V97L97 99.3H3L.7 97V3Z" />
      <path className="frame-line frame-line--inner" d="M4.3 2.1H95.7L97.9 4.2V95.8L95.7 97.9H4.3L2.1 95.8V4.2Z" />
      <path className="frame-ornament" d="M3 8V3H8M3 3l5 5M8 1.8 4.2 5.6M92 3h5v5M97 3l-5 5M92 1.8l3.8 3.8M3 92v5h5M3 97l5-5M8 98.2l-3.8-3.8M92 97h5v-5M97 97l-5-5M92 98.2l3.8-3.8" />
      <path className="frame-filigree" d="M1.5 14h2.8l1.8-1.8 1.8 1.8h3M98.5 14h-2.8l-1.8-1.8-1.8 1.8h-3M1.5 86h2.8l1.8 1.8 1.8-1.8h3M98.5 86h-2.8l-1.8 1.8-1.8-1.8h-3" />
      {crowned && <path className="frame-crown" d="M48.7 1.1 50 .05l1.3 1.05L50 2.2Z" />}
    </svg>
  )
}

export default DecorativeFrame
