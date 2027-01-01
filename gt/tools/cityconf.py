# what citygen.py needs to know about each city. skip: modelled by hand in the course file
CONF=dict(
 venezia=dict(o=(45.4341,12.3388),box=(-1330,-1060,1420,960),land='islands',h=(10,17.5),
  boat=lambda I:(lambda i:i>=I['wa']-6),
  far=lambda i,c,h:900 if h>27 else (520 if c[1]>540 else 290),
  skip=['^Basilica di San Marco$','^Palazzo Ducale$','^Campanile di San Marco$','^Santa Maria della Salute$','^Basilica di San Giorgio Maggiore$',"^Ponte di Rialto$","Torre dell'Orologio","^Ca' d'Oro$"],
  # the Rialto, the clock tower, the columns, the big bell tower
  skipbox=[(-254,-470,-196,-412),(0,-96,18,-70),(60,80,92,96),(8,-12,36,18)],
  arcade='Procurati|Biblioteca Nazionale Marciana'),
 firenze=dict(o=(43.7731,11.2560),box=(-1000,-700,1250,1700),land='plain',h=(11,19),side=1.5,
  boat=lambda I:(lambda i:False),fly=19,
  far=lambda i,c,h:1000 if h>24 else 600,
  skip=['^Cattedrale di Santa Maria del Fiore$','^Battistero di San G','^Campanile di Giotto$','^Palazzo Vecchio$','^Loggia dei Lanzi$','^Basilica di Santa Croce$','^Torre San Niccol','^Corridoio Vasariano$','^Cappella dei Principi$'],
  skipbox=[(-262,520,-196,618),(-14,392,50,458)],
  arcade='Galleria degli Uffizi'),
)
