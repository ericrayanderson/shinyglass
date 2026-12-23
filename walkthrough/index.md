# Change one line in a Shiny app

# Change one line in a Shiny app

See what happens to a bslib page when you change the launch call. The
same R code still moves the marker and calculates the walking time.

![](poster.webp)![](data:image/svg+xml;base64,PHN2ZyBhcmlhLWhpZGRlbj0idHJ1ZSIgdmlld2JveD0iMCAwIDE2IDE2Ij48cGF0aCBkPSJNMyAxLjVMMTQgOEwzIDE0LjVaIiAvPjwvc3ZnPg==)Play
· 0:45

[![Play · 0:45 — Trail guide
walkthrough](poster.webp)](https://ericrayanderson.github.io/shinyglass/walkthrough/trail-guide.mp4)

[Download the
walkthrough](https://ericrayanderson.github.io/shinyglass/walkthrough/trail-guide.mp4)

45 seconds · English captions [Read transcript](#transcript) [Download
MP4](https://ericrayanderson.github.io/shinyglass/walkthrough/trail-guide.mp4)

## Make the edit

With shinyglass 1.0 or later installed, find `shinyApp(ui, server)` in
`app.R`. Replace it with this call.

```
shinyglass::glass_app(ui, server)
```

Copy R code

Keep your argument names and launch options. Save the file and run your
app again.

[Using ui.R or a
framework?](https://ericrayanderson.github.io/shinyglass/articles/migrating.md)

## Follow along

Run this command in R to open the example locally. Choose **Pace**, then
**Brisk**. The estimate changes from 45 to 36 minutes.

    shinyglass::glass_demo("maps")

[Get both versions of Trail guide in R or
Python](https://ericrayanderson.github.io/shinyglass/gallery/index.html?app=maps)

## Transcript

On screen, the original Shiny app shows a map with a walking route from
the pier to the lookout. The navigation menu is in the upper right
corner.

This trail guide is a Shiny app, written in R. On a phone, I have to
open a menu to see my tabs.

With shinyglass installed, I can change just the last line. I swap
`shinyApp` for `glass_app` and keep the same UI and server.

On screen, the last line changes to `shinyglass::glass_app(ui, server)`.
Route, Itinerary and Pace appear in a floating bar.

Now when I run it, all three tabs are right under my thumb. Watch what
happens when I pick a faster pace. The walk drops from 45 minutes to 36.

Back on the route, the map and the estimate still update together.

On screen, tapping Next stop moves the blue dot to Market. The app shows
2.5 km to go and 25 minutes to the lookout.

And the app follows my phone into dark mode automatically. Try that same
line in your app.

Recorded in a phone-sized browser with the R example. The narration is
AI-generated.
