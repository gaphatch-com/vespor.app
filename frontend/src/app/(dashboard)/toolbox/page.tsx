"use client"

import { Binary, CircuitBoard, Ruler, Sigma, Hash } from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"
import { Card, CardContent } from "@/components/ui/card"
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
        eyebrow="Reference"
        title="Toolbox"
        subtitle="Quick engineering references — no lookups, no leaving the app."
      />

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
          <Card className="warm-shadow">
            <CardContent className="pt-6">
              <AsciiTable />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="big-o">
          <Card className="warm-shadow">
            <CardContent className="pt-6">
              <BigO />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="resistor">
          <Card className="warm-shadow">
            <CardContent className="pt-6">
              <Resistor />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="si">
          <Card className="warm-shadow">
            <CardContent className="pt-6">
              <SiPrefixes />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="units">
          <Card className="warm-shadow">
            <CardContent className="pt-6">
              <UnitConverter />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
