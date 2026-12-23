# Small line icons for controls and navigation

The package draws its own paths on a 24 unit grid. Icons inherit the
text color and scale with the surrounding font. Use visible labels
wherever possible. A decorative icon next to a text label needs no
accessible name.

## Usage

``` r
glass_icon(name, label = NULL, size = 1.2)

glass_icon_names()
```

## Arguments

- name:

  One of the names returned by `glass_icon_names()`.

- label:

  Optional accessible name when the image stands alone. A blank label
  makes the icon decorative.

- size:

  Icon size in em units.

## Value

An inline SVG tag, or a character vector of available names.

## Examples

``` r
glass_icon_names()
#>  [1] "add"        "back"       "bell"       "bicycle"    "binoculars"
#>  [6] "book"       "building"   "calendar"   "chart"      "chat"      
#> [11] "check"      "checklist"  "clock"      "close"      "cloud-sun" 
#> [16] "download"   "edit"       "eye"        "filter"     "folder"    
#> [21] "globe"      "heart"      "home"       "hospital"   "info"      
#> [26] "layers"     "leaf"       "list"       "location"   "map"       
#> [31] "moon"       "more"       "music"      "person"     "pie"       
#> [36] "pulse"      "receipt"    "search"     "share"      "spark"     
#> [41] "sun"        "table"      "tray"       "trend"      "waves"     
shiny::actionButton("go", "Search", icon = glass_icon("search"))
#> <button id="go" type="button" class="btn btn-default action-button"><span class="action-icon"><svg class="sg-icon" viewBox="0 0 24 24" width="1.2em" height="1.2em" focusable="false" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" aria-hidden="true">
#>       <path d="M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6"></path>
#>     </svg></span><span class="action-label">Search</span></button>
```
