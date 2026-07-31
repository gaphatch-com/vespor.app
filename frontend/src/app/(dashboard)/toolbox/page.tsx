"use client"

import { Binary, CircuitBoard, Ruler, Sigma, Hash } from "lucide-react"
import { Panel } from "@/components/control/panel"
import { PageHeader } from "@/components/layout/page-header"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AsciiTable } from "@/components/toolbox/ascii-table"
import { BigO } from "@/components/toolbox/big-o"
import { Resistor } from "@/components/toolbox/resistor"
import { SiPrefixes } from "@/components/toolbox/si-prefixes"
import { UnitConverter } from "@/components/toolbox/unit-converter"

export default function ToolboxPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader
        eyebrow="Study · Toolbox"
        title="Toolbox"
        accent="at hand"
        subtitle="Quick engineering references — no lookups, no leaving the app."
      />

      <Tabs defaultValue="ascii" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="ascii">
            <Binary className="h-4 w-4" />
            <span className="sr-only sm:not-sr-only">ASCII</span>
          </TabsTrigger>
          <TabsTrigger value="big-o">
            <Sigma className="h-4 w-4" />
            <span className="sr-only sm:not-sr-only">Big-O</span>
          </TabsTrigger>
          <TabsTrigger value="resistor">
            <CircuitBoard className="h-4 w-4" />
            <span className="sr-only sm:not-sr-only">Resistor</span>
          </TabsTrigger>
          <TabsTrigger value="si">
            <Hash className="h-4 w-4" />
            <span className="sr-only sm:not-sr-only">SI prefixes</span>
          </TabsTrigger>
          <TabsTrigger value="units">
            <Ruler className="h-4 w-4" />
            <span className="sr-only sm:not-sr-only">Units</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="ascii">
          <Panel title="ASCII table" bodyClassName="pt-5">
            <AsciiTable />
          </Panel>
        </TabsContent>

        <TabsContent value="big-o">
          <Panel title="Big-O complexity" bodyClassName="pt-5">
            <BigO />
          </Panel>
        </TabsContent>

        <TabsContent value="resistor">
          <Panel title="Resistor color code" bodyClassName="pt-5">
            <Resistor />
          </Panel>
        </TabsContent>

        <TabsContent value="si">
          <Panel title="SI prefixes" bodyClassName="pt-5">
            <SiPrefixes />
          </Panel>
        </TabsContent>

        <TabsContent value="units">
          <Panel title="Unit converter" bodyClassName="pt-5">
            <UnitConverter />
          </Panel>
        </TabsContent>
      </Tabs>
    </div>
  )
}
