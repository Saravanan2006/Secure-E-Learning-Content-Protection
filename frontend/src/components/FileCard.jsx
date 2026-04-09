function FileCard({ title, meta, action, footer, tone = "default" }) {
  return (
    <article className={`content-card ${tone}`}>
      <div>
        <h3>{title}</h3>
        <p>{meta}</p>
      </div>
      {footer ? <small>{footer}</small> : null}
      {action}
    </article>
  );
}

export default FileCard;

