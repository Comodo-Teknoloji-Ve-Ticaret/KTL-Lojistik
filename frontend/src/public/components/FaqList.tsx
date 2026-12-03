import ExpandMore from '@mui/icons-material/ExpandMore'
import { Accordion, AccordionDetails, AccordionSummary, Typography } from '@mui/material'
import type { Faq } from '../../api/types'

export function FaqList({ faqs, light }: { faqs: Faq[]; light?: boolean }) {
  return (
    <div>
      {faqs.map((f, i) => (
        <Accordion key={f.id} defaultExpanded={i === 0} disableGutters sx={light ? { borderColor: 'rgba(0,0,0,.1)', color: '#1B1E21' } : undefined}>
          <AccordionSummary expandIcon={<ExpandMore sx={{ color: light ? '#A9843F' : 'primary.main' }} />} sx={{ px: 0, py: 1 }}>
            <Typography component="h3" sx={{ fontWeight: 700, fontSize: '1.05rem', fontFamily: 'Montserrat, sans-serif' }}>
              {f.question}
            </Typography>
          </AccordionSummary>
          <AccordionDetails sx={{ px: 0, pt: 0 }}>
            <Typography sx={{ color: light ? '#5E5A52' : 'text.secondary', lineHeight: 1.75, whiteSpace: 'pre-line' }}>{f.answer}</Typography>
          </AccordionDetails>
        </Accordion>
      ))}
    </div>
  )
}
