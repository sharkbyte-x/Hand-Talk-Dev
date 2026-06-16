import { useState } from "react";
import { useListSigns, ListSignsLanguage } from "@workspace/api-client-react";
import { Layout } from "@/components/layout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search, Loader2, BookOpen } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDebounce } from "@/hooks/use-debounce";
import { proxyImageUrl } from "@/lib/utils";

export default function Library() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [language, setLanguage] = useState<ListSignsLanguage>(ListSignsLanguage.ASL);

  const { data, isLoading } = useListSigns(
    { 
      language, 
      search: debouncedSearch || undefined, 
      limit: 50 
    },
    { query: { keepPreviousData: true } }
  );

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-6xl flex-1 flex flex-col">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
          <div>
            <h1 className="text-3xl font-serif font-bold mb-2 flex items-center gap-3">
              <BookOpen className="w-8 h-8 text-primary" />
              Sign Library
            </h1>
            <p className="text-muted-foreground">Browse and search the dictionary of signs.</p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input 
                placeholder="Search words..." 
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Tabs value={language} onValueChange={(v) => setLanguage(v as ListSignsLanguage)} className="w-full sm:w-auto">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value={ListSignsLanguage.ASL}>ASL</TabsTrigger>
                <TabsTrigger value={ListSignsLanguage.NASL}>NASL</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </div>

        {language === ListSignsLanguage.NASL && (
          <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 mb-8 flex items-start gap-4">
            <Badge variant="secondary" className="bg-primary/10 text-primary shrink-0 mt-0.5">Early Access</Badge>
            <p className="text-sm text-muted-foreground leading-relaxed">
              The North American Sign Language (NASL) dictionary is currently in early access. 
              These signs have been contributed by community members and are subject to ongoing refinement 
              to ensure cultural accuracy and respect.
            </p>
          </div>
        )}

        {isLoading && !data ? (
          <div className="flex-1 flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <>
            {data?.signs.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-12 border rounded-xl border-dashed">
                <BookOpen className="w-12 h-12 text-muted-foreground/30 mb-4" />
                <h3 className="text-lg font-medium mb-1">No signs found</h3>
                <p className="text-muted-foreground">Try a different search term or language.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
                {data?.signs.map((sign) => (
                  <Card key={`${sign.language}-${sign.word}`} className="overflow-hidden group hover:border-primary/40 transition-colors">
                    <div className="aspect-square bg-muted/30 relative flex items-center justify-center border-b">
                      {sign.imageUrl ? (
                        <img 
                          src={proxyImageUrl(sign.imageUrl)} 
                          alt={`Sign for ${sign.word}`} 
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="text-center p-4">
                          <span className="text-4xl font-mono text-muted-foreground/30 uppercase tracking-widest block mb-2">
                            {sign.word.substring(0, 3)}
                          </span>
                          <Badge variant="outline" className="text-[10px] uppercase">Fingerspelled</Badge>
                        </div>
                      )}
                      
                      {sign.isNaslEarlyAccess && (
                        <Badge className="absolute top-2 right-2 text-[10px] bg-background/80 text-foreground backdrop-blur-sm border-none shadow-sm hover:bg-background/90">
                          Early Access
                        </Badge>
                      )}
                    </div>
                    <CardContent className="p-4">
                      <h3 className="font-semibold text-lg capitalize mb-1 group-hover:text-primary transition-colors">{sign.word}</h3>
                      <div className="flex flex-wrap gap-2 items-center text-xs text-muted-foreground">
                        <span>{sign.language}</span>
                        {sign.contributor && (
                          <>
                            <span>•</span>
                            <span className="truncate" title={sign.contributor}>By {sign.contributor}</span>
                          </>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
