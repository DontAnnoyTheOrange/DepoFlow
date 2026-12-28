"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { money, moneyShort } from "@/lib/format";

export function SalesChart({ data }: { data: { label: string; value: number }[] }) {
  return (
    <>
      <div className="h-64" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--color-border)" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={13} stroke="var(--color-muted-foreground)" />
            <YAxis tickLine={false} axisLine={false} width={56} fontSize={13} stroke="var(--color-muted-foreground)" tickFormatter={(v: number) => moneyShort(v)} />
            <Tooltip cursor={{ fill: "var(--color-muted)" }} formatter={(v) => [money(Number(v)), "Won value"]} />
            <Bar dataKey="value" fill="var(--color-primary)" radius={[3, 3, 0, 0]} maxBarSize={44} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>Value of won deals by month</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <th scope="row">{d.label}</th>
              <td>{money(d.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
