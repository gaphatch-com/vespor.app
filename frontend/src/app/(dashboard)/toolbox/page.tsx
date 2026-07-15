"use client"

import { Binary, CircuitBoard, Ruler, Sigma, Hash } from "lucide-react"
import { Panel } from "@/components/control/panel"
import { StatusLamp } from "@/components/control/status-lamp"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AsciiTable } from "@/components/toolbox/ascii-table"
import { BigO } from "@/components/toolbox/big-o"
import { Resistor } from "@/components/toolbox/resistor"
import { SiPrefixes } from "@/components/toolbox/si-prefixes"
import { UnitConverter } from "@/components/toolbox/unit-converter"

export default function ToolboxPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      {/* Boot header */}
      <div className="cr-boot flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="label-mono text-primary">REFERENCE // TOOLBOX</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-foreground">
            Toolbox
          </h1>
          <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
            Quick engineering references — no lookups, no leaving the app.
          </p>
        </div>
        <StatusLamp tone="live" label="LIVE" />
      </div>

      <Tabs defaultValue="ascii" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="ascii">
            <Binary className="h-4 w-4" />
            <span className="hidden sm:inline">ASCII</span>
          </TabsTrigger>
          <TabsTrigger value="big-o">
            <Sigma className="h-4 w-4" />
            <span className="hidden sm:inline">Big-O</span>
          </TabsTrigger>
          <TabsTrigger value="resistor">
            <CircuitBoard className="h-4 w-4" />
            <span className="hidden sm:inline">Resistor</span>
          </TabsTrigger>
          <TabsTrigger value="si">
            <Hash className="h-4 w-4" />
            <span className="hidden sm:inline">SI prefixes</span>
          </TabsTrigger>
          <TabsTrigger value="units">
            <Ruler className="h-4 w-4" />
            <span className="hidden sm:inline">Units</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="ascii">
          <Panel title="ASCII // TABLE" bodyClassName="pt-5">
            <AsciiTable />
          </Panel>
        </TabsContent>

        <TabsContent value="big-o">
          <Panel title="BIG-O // COMPLEXITY" bodyClassName="pt-5">
            <BigO />
          </Panel>
        </TabsContent>

        <TabsContent value="resistor">
          <Panel title="RESISTOR // COLOR CODE" bodyClassName="pt-5">
            <Resistor />
          </Panel>
        </TabsContent>

        <TabsContent value="si">
          <Panel title="SI // PREFIXES" bodyClassName="pt-5">
            <SiPrefixes />
          </Panel>
        </TabsContent>

        <TabsContent value="units">
          <Panel title="UNIT // CONVERTER" bodyClassName="pt-5">
            <UnitConverter />
          </Panel>
        </TabsContent>
      </Tabs>
    </div>
  )
}
