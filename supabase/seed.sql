-- Fictional sample data for local development only; real members are imported separately.

INSERT INTO public.members (full_name, nickname, email, phone, joined_on, status, left_on, notes) VALUES
    ('Joaquim Fernandes Rato', 'Rato', 'joaquim.rato@example.com', '910000001', '2015-03-01', 'ativo', NULL, NULL),
    ('Maria do Carmo Pires', NULL, 'carmo.pires@example.com', '910000002', '2018-06-15', 'ativo', NULL, NULL),
    ('António Manuel Sousa', 'Toninho', 'toninho@example.com', '910000003', '2012-01-10', 'ativo', NULL, 'Ajuda no bar às sextas.'),
    ('Beatriz Lopes Vaz', NULL, 'beatriz.vaz@example.com', NULL, '2026-05-03', 'ativo', NULL, 'Novo sócio'),
    ('Carlos Alberto Mota', 'Alemão', NULL, '910000005', '2010-09-01', 'ativo', NULL, NULL),
    ('Duarte Nuno Teixeira', NULL, 'duarte.t@example.com', '910000006', '2019-02-20', 'suspenso', NULL, NULL),
    ('Fernanda Costa Lima', 'Nanda', 'nanda@example.com', '910000007', '2016-11-05', 'ativo', NULL, NULL),
    ('Rui Pedro Antunes', NULL, 'rui.antunes@example.com', '910000008', '2014-04-01', 'saiu', '2026-03-31', 'Deixou de ser sócio com as quotas pagas.');

SELECT public.record_fee_payment(id, '2026-01-01', 12, '2026-01-08', 'transferencia', 'Ano inteiro')
FROM public.members WHERE full_name = 'Joaquim Fernandes Rato';
SELECT public.record_fee_payment(id, '2026-01-01', 6, '2026-02-02', 'numerario', NULL)
FROM public.members WHERE full_name = 'Maria do Carmo Pires';
SELECT public.record_fee_payment(id, '2026-07-01', 3, '2026-07-10', 'mbway', NULL)
FROM public.members WHERE full_name = 'Maria do Carmo Pires';
SELECT public.record_fee_payment(id, '2026-01-01', 10, '2026-02-14', 'evento', 'Trabalho no Carnaval')
FROM public.members WHERE full_name = 'António Manuel Sousa';
SELECT public.record_fee_payment(id, '2026-05-01', 3, '2026-05-03', 'transferencia', NULL)
FROM public.members WHERE full_name = 'Beatriz Lopes Vaz';
SELECT public.record_fee_payment(id, '2026-01-01', 4, '2026-02-09', 'transferencia', NULL)
FROM public.members WHERE full_name = 'Carlos Alberto Mota';
SELECT public.record_fee_payment(id, '2026-01-01', 15, '2026-10-08', 'transferencia', 'Pago até março de 2027')
FROM public.members WHERE full_name = 'Fernanda Costa Lima';
SELECT public.record_fee_payment(id, '2026-01-01', 3, '2026-01-20', 'numerario', NULL)
FROM public.members WHERE full_name = 'Rui Pedro Antunes';
