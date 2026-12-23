# Analytical displays

Present measurements with units, explicitly labeled trends, compact line
charts, legends and activity histories. A trend compares against a
previous observation in the same units. A small line chart is a static
SVG with a textual alternative.

## Usage

``` r
glass_metric(label, value, unit = NULL, previous = NULL)

glass_metric_group(..., label = "Key figures")

glass_sparkline(values, label = "Trend", area = FALSE)

glass_trend(value, previous, unit = NULL)

glass_legend(labels, colors)

glass_filter_bar(..., label = "Filters")

glass_summary(title, ...)

glass_activity_feed(items, label = "Activity")

glass_timeline(items, label = "Timeline")

glass_status_badge(
  label,
  status = c("neutral", "success", "warning", "danger")
)
```

## Arguments

- label, title:

  Heading, label or text alternative.

- value, previous:

  Current and previous measurements.

- unit:

  Optional unit suffix.

- ...:

  Children of the group or summary.

- values:

  Finite numeric observations.

- area:

  Shade between the line and zero. With shading, the scale always
  includes zero.

- labels, colors:

  Legend labels and matching hex colors.

- items:

  Events in display order.

- status:

  Status category.

## Value

Shiny UI tags.

## Examples

``` r
glass_metric_group(glass_metric("Visits", 240, previous = 210))
#> <div class="sg-group sg-metrics" role="group" aria-label="Key figures">
#>   <div class="sg-metric">
#>     <span>Visits</span>
#>     <strong class="sg-numeric">
#>       240
#>       <small></small>
#>     </strong>
#>     <span class="sg-trend sg-numeric">
#>       Up
#>        
#>       30
#>     </span>
#>   </div>
#> </div>
glass_sparkline(c(1, 4, 2, 6), "Weekly visits")
#> <svg viewBox="0 0 120 32" class="sg-sparkline" role="img" aria-label="Weekly visits 1, 4, 2, 6">
#>   <polyline points="2.00,30.00 40.67,13.20 79.33,24.40 118.00,2.00" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"></polyline>
#> </svg>
```
