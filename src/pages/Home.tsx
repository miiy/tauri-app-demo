import { PageLayout } from "@/components/page-layout";

function HomePage() {
  return (
    <PageLayout>
      <section className="rounded-3xl bg-card p-5 sm:p-6">
        <p className="text-sm leading-7 text-muted-foreground sm:text-base">
          Home
        </p>
      </section>
    </PageLayout>
  );
}

export default HomePage;
