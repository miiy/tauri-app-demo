import { PageLayout } from "@/components/page-layout";

function AboutPage() {
  return (
    <PageLayout>
      <section className="rounded-3xl bg-card p-5 sm:p-6">
        <p className="text-sm leading-7 text-muted-foreground sm:text-base">
          About
        </p>
      </section>
    </PageLayout>
  );
}

export default AboutPage;
