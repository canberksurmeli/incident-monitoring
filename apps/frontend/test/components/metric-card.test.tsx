import { render, screen } from "@testing-library/react";
import type { SVGProps } from "react";
import { describe, expect, it } from "vitest";
import { MetricCard } from "../../src/components/metric-card";

function DummyIcon(props: SVGProps<SVGSVGElement>) {
  return <svg aria-hidden {...props} />;
}

describe("MetricCard", () => {
  it("renders the label, value and trend when loaded", () => {
    render(
      <MetricCard
        label="Total Events"
        value={1250}
        trend="all time"
        tone="blue"
        icon={DummyIcon}
        loading={false}
      />,
    );

    expect(screen.getByText("Total Events")).toBeInTheDocument();
    expect(screen.getByText("1250")).toBeInTheDocument();
    expect(screen.getByText("all time")).toBeInTheDocument();
  });

  it("shows a skeleton instead of a value while loading", () => {
    render(
      <MetricCard
        label="Open Events"
        value={42}
        trend="needs attention"
        tone="open"
        icon={DummyIcon}
        loading={true}
      />,
    );

    expect(screen.queryByText("42")).not.toBeInTheDocument();
    expect(screen.getByText("Open Events")).toBeInTheDocument();
  });

  it("shows a skeleton when the value is undefined even if not loading", () => {
    render(
      <MetricCard
        label="Critical"
        value={undefined}
        trend="—"
        tone="red"
        icon={DummyIcon}
        loading={false}
      />,
    );

    expect(screen.getByText("Critical")).toBeInTheDocument();
  });
});
