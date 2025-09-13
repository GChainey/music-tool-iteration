import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Music, Guitar, ArrowRight } from "lucide-react"

export default function Home() {
  const tools = [
    {
      title: "Practice Tool",
      description: "Organize your practice routine, track progress, and build consistent habits. Includes text-to-lesson-plan feature for converting notes into exercises.",
      icon: Music,
      href: "/practice-tool",
      status: "Available"
    },
    {
      title: "Guitar Chord Finder",
      description: "Find and learn guitar chords with interactive diagrams, fingering positions, and chord progressions.",
      icon: Guitar,
      href: "/chord-finder",
      status: "Coming Soon"
    }
  ]

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-4 flex items-center justify-center gap-3">
          <Music className="w-10 h-10" />
          Music Tools Suite
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          A comprehensive collection of tools to enhance your musical journey. Practice, learn, and create with our suite of music applications.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
        {tools.map((tool) => (
          <Card key={tool.title} className="group hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex items-center gap-3 mb-2">
                <tool.icon className="w-8 h-8 text-primary" />
                <div className="flex-1">
                  <CardTitle className="text-xl">{tool.title}</CardTitle>
                  <span className={`text-sm px-2 py-1 rounded-full ${
                    tool.status === "Available"
                      ? "bg-green-100 text-green-800"
                      : "bg-yellow-100 text-yellow-800"
                  }`}>
                    {tool.status}
                  </span>
                </div>
              </div>
              <CardDescription className="text-base">
                {tool.description}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {tool.status === "Available" ? (
                <Link href={tool.href}>
                  <Button className="w-full group-hover:bg-primary/90 transition-colors">
                    Open Tool
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              ) : (
                <Button disabled className="w-full">
                  Coming Soon
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="text-center mt-12">
        <p className="text-muted-foreground">
          More tools coming soon! Have a suggestion? Let us know what music tools would help your practice.
        </p>
      </div>
    </div>
  )
}
