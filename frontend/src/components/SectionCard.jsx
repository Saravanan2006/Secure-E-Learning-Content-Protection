function SectionCard({ title, description, children, actions }) {
  return (
    <section className="panel section-card">
      <div className="section-head">
        <div>
          <h2>{title}</h2>
          {description ? <p>{description}</p> : null}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

export default SectionCard;

