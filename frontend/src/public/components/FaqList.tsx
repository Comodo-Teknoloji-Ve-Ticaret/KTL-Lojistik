import Add from '@mui/icons-material/Add'
import { Accordion, AccordionDetails, AccordionSummary, Typography } from '@mui/material'
import type { Faq } from '../../api/types'
import { brand } from '../theme'

export function FaqList({ faqs }: { faqs: Faq[] }) {
  return (
    <div>
      {faqs.map((f, i) => (
        <Accordion key={f.id} defaultExpanded={i === 0} disableGutters sx={{ '&.Mui-expanded .MuiAccordionSummary-expandIconWrapper': { transform: 'rotate(45deg)' } }}>
          <AccordionSummary expandIcon={<Add sx={{ color: brand.goldDeep }} />} sx={{ px: 0, py: 1.25 }}>
            <Typography component="h3" sx={{ fontFamily: 'Lexend', fontWeight: 500, fontSize: '1.075rem', color: brand.heading, pr: 2 }}>
              {f.question}
            </Typography>
          </AccordionSummary>
          <AccordionDetails sx={{ px: 0, pt: 0, pb: 2.5 }}>
            <Typography sx={{ color: brand.body, whiteSpace: 'pre-line', maxWidth: 760 }}>{f.answer}</Typography>
          </AccordionDetails>
        </Accordion>
      ))}
    </div>
  )
}
