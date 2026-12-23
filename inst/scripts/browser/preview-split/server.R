shinyServer(function(input, output, session) {
  output$where <- renderText(station(input$step))
})
